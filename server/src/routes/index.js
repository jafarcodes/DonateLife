import { Router } from 'express';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { uploadPhoto } from '../middleware/upload.js';
import * as v from '../validators/index.js';
import * as auth from '../controllers/authController.js';
import * as user from '../controllers/userController.js';
import * as donor from '../controllers/donorController.js';
import * as request from '../controllers/requestController.js';
import * as matching from '../controllers/matchingController.js';
import * as contact from '../controllers/contactController.js';
import * as donation from '../controllers/donationController.js';
import * as notif from '../controllers/notificationController.js';
import * as admin from '../controllers/adminController.js';
import * as analytics from '../controllers/analyticsController.js';
import * as misc from '../controllers/miscController.js';
import * as doctor from '../controllers/doctorController.js';
import * as district from '../controllers/districtController.js';

const r = Router();
const adminOnly = [protect, authorize('admin')];

// Auth
r.post('/auth/register', authLimiter, validate(v.registerSchema), auth.register);
r.post('/auth/login', authLimiter, validate(v.loginSchema), auth.login);
r.post('/auth/logout', auth.logout);
r.get('/auth/demo-status', auth.demoStatus);
r.post('/auth/demo-login', authLimiter, validate(v.demoLoginSchema), auth.demoLogin);
r.get('/auth/me', protect, auth.me);
r.post('/auth/forgot-password', authLimiter, validate(v.forgotSchema), auth.forgotPassword);
r.post('/auth/reset-password', authLimiter, validate(v.resetSchema), auth.resetPassword);

// Users
r.get('/users/profile', protect, user.getProfile);
r.put('/users/profile', protect, validate(v.profileSchema), user.updateProfile);
r.post('/users/photo', protect, uploadPhoto, user.uploadPhotoHandler);

// Donors
r.get('/donors', donor.listDonors);
r.get('/donors/profile', protect, authorize('donor'), donor.getOwnProfile);
r.post('/donors/profile', protect, authorize('donor'), validate(v.donorProfileSchema), donor.createProfile);
r.put('/donors/profile', protect, authorize('donor'), validate(v.donorProfileSchema.partial()), donor.updateProfile);
r.patch('/donors/availability', protect, authorize('donor'), validate(v.availabilitySchema), donor.setAvailability);
r.post('/donors/verification-request', protect, authorize('donor'), donor.requestVerification);
r.get('/donors/:id', donor.getDonor);

// Blood requests
r.post('/requests', protect, authorize('seeker', 'hospital', 'admin'), validate(v.requestSchema), request.createRequest);
r.get('/requests', optionalAuth, request.listRequests);
r.get('/requests/:id', optionalAuth, request.getRequest);
r.put('/requests/:id', protect, validate(v.requestUpdateSchema), request.updateRequest);
r.patch('/requests/:id/status', protect, validate(v.statusSchema), request.updateStatus);
r.delete('/requests/:id', protect, request.deleteRequest);
r.post('/requests/:id/respond', protect, authorize('donor'), validate(v.respondSchema), request.respondToRequest);

// Matching + contact requests
r.get('/matching/donors', protect, validate(v.matchingQuery, 'query'), matching.matchDonors);
r.post('/contact-requests', protect, authorize('seeker', 'hospital', 'admin'), validate(v.contactRequestSchema), contact.createContactRequest);
r.get('/contact-requests', protect, contact.listContactRequests);
r.patch('/contact-requests/:id', protect, authorize('donor'), validate(v.contactDecisionSchema), contact.decideContactRequest);

// Donations
r.post('/donations', protect, authorize('donor'), validate(v.donationSchema), donation.createDonation);
r.get('/donations/history', protect, authorize('donor'), donation.donationHistory);

// Notifications
r.get('/notifications', protect, notif.listNotifications);
r.patch('/notifications/read-all', protect, notif.markAllRead);
r.patch('/notifications/:id/read', protect, notif.markRead);

// Doctors (public directory; filters must be declared before /:id)
r.get('/doctors/filters', doctor.doctorFilters);
r.get('/doctors/profile', protect, authorize('doctor'), doctor.getOwnProfile);
r.put('/doctors/profile', protect, authorize('doctor'), validate(v.doctorUpdateSchema), doctor.updateOwnProfile);
r.patch('/doctors/availability', protect, authorize('doctor'), validate(v.doctorAvailabilitySchema), doctor.updateOwnAvailability);
r.get('/doctors', doctor.listDoctors);
r.get('/doctors/:id', doctor.getDoctor);

// Public data
r.get('/public/stats', misc.publicStats);
r.get('/districts', district.districtOverview);
r.get('/hospitals', misc.listHospitals);
r.post('/contact', authLimiter, validate(v.contactFormSchema), misc.contactForm);
r.post('/complaints', protect, validate(v.complaintSchema), misc.createComplaint);

// Admin
r.get('/admin/dashboard', ...adminOnly, admin.dashboard);
r.get('/admin/users', ...adminOnly, admin.listUsers);
r.get('/admin/requests', ...adminOnly, admin.listRequests);
r.get('/admin/donations', ...adminOnly, admin.listDonations);
r.get('/admin/complaints', ...adminOnly, admin.listComplaints);
r.get('/admin/notifications', ...adminOnly, admin.monitorNotifications);
r.get('/admin/hospitals', ...adminOnly, misc.adminListHospitals);
r.post('/admin/hospitals', ...adminOnly, validate(v.hospitalSchema), misc.createHospital);
r.put('/admin/hospitals/:id', ...adminOnly, validate(v.hospitalSchema.partial()), misc.updateHospital);
r.delete('/admin/hospitals/:id', ...adminOnly, misc.deleteHospital);
r.patch('/admin/users/:id/verify', ...adminOnly, validate(v.verifyUserSchema), admin.verifyUser);
r.patch('/admin/users/:id/suspend', ...adminOnly, validate(v.suspendSchema), admin.suspendUser);
r.patch('/admin/donations/:id/verify', ...adminOnly, validate(v.verifyDonationSchema), admin.verifyDonation);
r.patch('/admin/complaints/:id', ...adminOnly, validate(v.complaintUpdateSchema), admin.updateComplaint);

r.get('/admin/districts', ...adminOnly, district.adminDistrictStats);
r.get('/admin/donors', ...adminOnly, admin.listDonorsAdmin);
r.get('/admin/doctors', ...adminOnly, doctor.adminListDoctors);
r.patch('/admin/doctors/:id/verify', ...adminOnly, validate(v.doctorVerifySchema), doctor.setDoctorVerified);
r.patch('/admin/doctors/:id/active', ...adminOnly, validate(v.activeSchema), doctor.setDoctorActive);
r.get('/admin/demo', ...adminOnly, admin.demoSummary);
r.patch('/admin/demo/active', ...adminOnly, validate(v.activeSchema), admin.setDemoActive);
r.post('/admin/doctors', ...adminOnly, validate(v.doctorSchema), doctor.createDoctor);
r.put('/admin/doctors/:id', ...adminOnly, validate(v.doctorSchema.partial()), doctor.updateDoctor);
r.delete('/admin/doctors/:id', ...adminOnly, doctor.deleteDoctor);

// Analytics
r.get('/analytics/overview', ...adminOnly, analytics.overview);

export default r;
