import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Tabs from '../../components/common/Tabs';
import RequestForm from './RequestForm';
import MyRequests from './MyRequests';
import MatchSearch from './MatchSearch';
import ContactRequestsPanel from '../notifications/ContactRequestsPanel';
import ComplaintForm from './ComplaintForm';
import { Notice } from '../../components/common/ui';

export default function SeekerDashboard() {
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  const pendingHospital = user.role === 'hospital' && !user.isApproved;
  const auto = user.role === 'hospital' && user.isApproved;
  return (
    <div className="space-y-5">
      {pendingHospital && <Notice tone="amber">Your hospital account is awaiting administrator approval. Your requests will be reviewed manually until then.</Notice>}
      <Tabs tabs={[
        ['My requests', <MyRequests key={`m${version}`} />],
        ['New request', <RequestForm key="n" autoApproved={auto} onDone={() => setVersion((v) => v + 1)} />],
        ['Find matching donors', <MatchSearch key="s" />],
        ['Contact requests', <ContactRequestsPanel key="c" role="seeker" />],
        ['Report a problem', <ComplaintForm key="x" />],
      ]} />
    </div>
  );
}
