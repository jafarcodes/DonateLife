import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/common/ui';
import DonorDashboard from '../features/donors/DonorDashboard';
import SeekerDashboard from '../features/requests/SeekerDashboard';
import AdminDashboard from '../features/admin/AdminDashboard';
import DoctorDashboard from '../features/doctors/DoctorDashboard';
import { Badge } from '../components/common/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const titles = { donor: 'Donor dashboard', seeker: 'Patient dashboard', doctor: 'Doctor dashboard', hospital: 'Hospital dashboard', admin: 'Admin dashboard' };
  return (
    <>
      <PageHeader title={titles[user.role]} subtitle={`Signed in as ${user.name}`} />
      {user.isDemo && <div className="bg-amber-50 py-2 text-center text-sm text-amber-900"><Badge tone="amber">Demo account</Badge> This is a fictional demo account for testing. Do not enter real personal information.</div>}
      <div className="container-page py-8">
        {user.role === 'donor' && <DonorDashboard />}
        {user.role === 'doctor' && <DoctorDashboard />}
        {['seeker', 'hospital'].includes(user.role) && <SeekerDashboard />}
        {user.role === 'admin' && <AdminDashboard />}
      </div>
    </>
  );
}
