import { RequestsBoard } from './BloodRequests';

export default function EmergencyRequests() {
  return <RequestsBoard emergencyOnly title="Emergency blood requests" subtitle="Time-sensitive requests, shown only when real and approved." />;
}
