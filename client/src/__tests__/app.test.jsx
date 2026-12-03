import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const T = { timeout: 20000 };
const renderApp = (path) => render(<MemoryRouter initialEntries={[path]}><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></MemoryRouter>);
const field = (label) => screen.getByText(label, { selector: 'label' }).parentElement.querySelector('input,select,textarea');
const apiCall = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return r.json();
};
const demoToken = async (role) => (await apiCall('POST', '/auth/demo-login', null, { role })).data.token;

describe('demo login on the login page', () => {
  it.each([['Donor', 'Donor dashboard'], ['Patient', 'Patient dashboard'], ['Doctor', 'Doctor dashboard'], ['Admin', 'Admin dashboard']])('Demo %s button logs in and shows the %s with a demo badge', async (label, heading) => {
    renderApp('/login');
    const btn = await screen.findByRole('button', { name: `Demo ${label}` }, T);
    expect(screen.getByText('Demo Login')).toBeInTheDocument();
    await userEvent.click(btn);
    expect(await screen.findByRole('heading', { name: heading }, T)).toBeInTheDocument();
    expect((await screen.findAllByText('Demo account', {}, T)).length).toBeGreaterThan(0);
  });
});

describe('public pages fetch live data', () => {
  it('home shows all 38 districts with live counts', async () => {
    renderApp('/');
    await screen.findByText('Donors and doctors in all 38 districts', {}, T);
    await waitFor(() => expect(screen.getAllByText('20 donors · 20 doctors').length).toBe(38), T);
    expect(screen.getByText('Ariyalur')).toBeInTheDocument();
    expect(screen.getByText('Virudhunagar')).toBeInTheDocument();
  });

  it('doctors page filters by district and specialty', async () => {
    renderApp('/doctors?district=Madurai');
    expect(await screen.findByText('20 doctor(s) found in Madurai', {}, T)).toBeInTheDocument();
    expect(screen.getAllByText('Demo profile').length).toBeGreaterThan(0);
    await waitFor(() => expect(field('Specialty').options.length).toBe(13), T);
    await userEvent.selectOptions(field('Specialty'), 'Hematologist');
    expect(await screen.findByText('2 doctor(s) found in Madurai', {}, T)).toBeInTheDocument();
    await userEvent.type(field('Name / hospital / town'), 'zzzz-no-match');
    expect(await screen.findByText('No doctors found', {}, T)).toBeInTheDocument();
  });

  it('find donors filters by district, blood group and name; shows no contact details', async () => {
    renderApp('/find-donors?district=Salem');
    expect(await screen.findByText('20 donor(s) found in Salem', {}, T)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/@demo\.donatelife|00000 \d{5}/);
    await userEvent.selectOptions(field('Blood group'), 'AB-');
    expect(await screen.findByText('1 donor(s) found in Salem', {}, T)).toBeInTheDocument();
    await userEvent.selectOptions(field('Blood group'), '');
    await userEvent.type(field('Name'), 'zzzz-no-match');
    expect(await screen.findByText('No donors found', {}, T)).toBeInTheDocument();
  });
});

describe('role dashboards', () => {
  it('patient creates a blood request from the UI and can cancel it', async () => {
    const tok = await demoToken('patient');
    localStorage.setItem('donatelife_token', tok);
    renderApp('/dashboard');
    await screen.findByRole('heading', { name: 'Patient dashboard' }, T);
    await screen.findByText('Demo Coimbatore District Hospital', { exact: false }, T);
    await userEvent.click(screen.getByRole('tab', { name: 'New request' }));
    await waitFor(() => expect(field('District').options.length).toBe(39), T);
    await userEvent.selectOptions(field('Required blood group'), 'B-');
    await userEvent.type(field('Hospital name'), 'UI Test Hospital');
    await userEvent.selectOptions(field('District'), 'Nilgiris');
    await userEvent.type(field('City / town'), 'Coonoor');
    fireEvent.change(field('Required date'), { target: { value: new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10) } });
    await userEvent.type(field('Contact phone'), '9876512345');
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    expect(await screen.findByText('Request submitted for administrator review.', {}, T)).toBeInTheDocument();
    const mine = await apiCall('GET', '/requests?mine=true&limit=50', tok);
    const created = mine.data.find((r) => r.hospitalName === 'UI Test Hospital');
    expect(created).toMatchObject({ district: 'Nilgiris', bloodGroup: 'B-', status: 'Pending' });
    // cancel through the API and clean up
    expect((await apiCall('PATCH', `/requests/${created._id}/status`, tok, { status: 'Cancelled' })).data.status).toBe('Cancelled');
    await apiCall('DELETE', `/requests/${created._id}`, tok);
  });

  it('doctor updates availability from the dashboard and it persists', async () => {
    const tok = await demoToken('doctor');
    localStorage.setItem('donatelife_token', tok);
    renderApp('/dashboard');
    await screen.findByRole('heading', { name: 'Doctor dashboard' }, T);
    await userEvent.click(screen.getByRole('tab', { name: 'Availability' }));
    const box = screen.getByLabelText ? screen.getByText('I am currently accepting patients').closest('label').querySelector('input') : null;
    expect(box).toBeChecked();
    await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Save availability' }));
    expect(await screen.findByText('Availability updated', {}, T)).toBeInTheDocument();
    expect((await apiCall('GET', '/doctors/profile', tok)).data.isAvailable).toBe(false);
    await apiCall('PATCH', '/doctors/availability', tok, { isAvailable: true }); // restore
  });

  it('donor dashboard lists requests for their district and profile fields', async () => {
    localStorage.setItem('donatelife_token', await demoToken('donor'));
    renderApp('/dashboard');
    await screen.findByRole('heading', { name: 'Donor dashboard' }, T);
    await userEvent.click(screen.getByRole('tab', { name: 'My profile' }));
    expect(await screen.findByText('Date of birth (private)', {}, T)).toBeInTheDocument();
    await waitFor(() => expect(field('District').value).toBe('Coimbatore'), T);
    expect(field('Blood group').value).toBe('O+');
  });

  it('admin sees 38 districts at 20/20 demo donors and doctors, and can filter donors by district', async () => {
    localStorage.setItem('donatelife_token', await demoToken('admin'));
    renderApp('/dashboard');
    await screen.findByRole('heading', { name: 'Admin dashboard' }, T);
    await userEvent.click(screen.getByRole('tab', { name: 'Districts' }));
    const rows = await screen.findAllByRole('row', {}, T);
    await waitFor(() => expect(screen.getAllByRole('row').length).toBe(39), T);
    const tenkasi = screen.getAllByRole('row').find((r) => within(r).queryByText('Tenkasi'));
    expect(tenkasi.textContent).toMatch(/Tenkasi\s*20\s*20 \/ 0\s*20\s*20 \/ 0/);
    await userEvent.click(screen.getByRole('tab', { name: 'Donors' }));
    await waitFor(() => expect(document.querySelector('select')).toBeTruthy(), T);
    await userEvent.selectOptions(screen.getAllByRole('combobox')[0], 'Tenkasi');
    expect(await screen.findByText('20 results', { exact: false }, T)).toBeInTheDocument();
  });
});

describe('register page', () => {
  it('shows district select with all 38 districts and doctor fields', async () => {
    renderApp('/register');
    await waitFor(() => expect(field('District').options.length).toBe(39), T);
    await userEvent.selectOptions(field('I am a'), 'doctor');
    expect(await screen.findByText('Specialty')).toBeInTheDocument();
    expect(screen.getByText('Consultation fee (₹)')).toBeInTheDocument();
  });
});
