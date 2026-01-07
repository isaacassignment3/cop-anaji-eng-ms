'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Users2, Send, TrendingUp, Loader2, MessageSquare, UserPlus, Group, Activity } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  status?: 'active' | 'inactive';
  dateJoined?: any;
};

type Group = {
  id: string;
  name: string;
  createdAt: any;
};

type SmsMessage = {
    id: string;
    content: string;
    sentAt: any;
    recipientCount: number;
}

type ActivityItem = {
    id: string;
    type: 'new-member' | 'new-group' | 'sms-sent';
    timestamp: any;
    data: any;
}


export default function DashboardPage() {
  const firestore = useFirestore();

  const membersQuery = useMemoFirebase(
    () => query(collection(firestore, 'users'), orderBy('dateJoined', 'desc'), limit(5)),
    [firestore]
  );
  const { data: members, isLoading: membersLoading } = useCollection<Member>(membersQuery);

  const groupsQuery = useMemoFirebase(
    () => query(collection(firestore, 'groups'), orderBy('createdAt', 'desc'), limit(5)),
    [firestore]
  );
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);
  
  const smsHistoryQuery = useMemoFirebase(
    () => query(collection(firestore, 'smsHistory'), orderBy('sentAt', 'desc'), limit(5)),
    [firestore]
  );
  const { data: smsHistory, isLoading: smsLoading } = useCollection<SmsMessage>(smsHistoryQuery);
  
  const isLoading = membersLoading || groupsLoading || smsLoading;

  const activeMembersCount = useMemo(
    () => members?.filter((m) => m.status === 'active').length || 0,
    [members]
  );
  
  const allActivities = useMemo(() => {
    const activities: ActivityItem[] = [];

    if (members) {
        members.forEach(member => activities.push({
            id: `member-${member.id}`,
            type: 'new-member',
            timestamp: member.dateJoined,
            data: member
        }));
    }
    if (groups) {
        groups.forEach(group => activities.push({
            id: `group-${group.id}`,
            type: 'new-group',
            timestamp: group.createdAt,
            data: group
        }));
    }
    if (smsHistory) {
        smsHistory.forEach(sms => activities.push({
            id: `sms-${sms.id}`,
            type: 'sms-sent',
            timestamp: sms.sentAt,
            data: sms
        }));
    }

    // Sort by timestamp descending
    activities.sort((a, b) => {
        const timeA = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : 0;
        const timeB = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : 0;
        return timeB - timeA;
    });

    return activities.slice(0, 5); // Get top 5 recent activities

  }, [members, groups, smsHistory]);
  
  const renderActivity = (activity: ActivityItem) => {
    const timeAgo = activity.timestamp?.toDate ? formatDistanceToNow(activity.timestamp.toDate(), { addSuffix: true }) : '';

    switch(activity.type) {
        case 'new-member':
            return (
                <div key={activity.id} className="flex items-center gap-4">
                    <div className="bg-secondary p-3 rounded-full"><UserPlus className="h-5 w-5 text-primary"/></div>
                    <div>
                        <p className="font-semibold">New Member Added</p>
                        <p className="text-sm text-muted-foreground">{activity.data.firstName} {activity.data.lastName} joined the system.</p>
                    </div>
                    <p className="text-sm text-muted-foreground ml-auto whitespace-nowrap">{timeAgo}</p>
                </div>
            )
        case 'new-group':
            return (
                 <div key={activity.id} className="flex items-center gap-4">
                    <div className="bg-secondary p-3 rounded-full"><Group className="h-5 w-5 text-primary"/></div>
                    <div>
                        <p className="font-semibold">New Group Created</p>
                        <p className="text-sm text-muted-foreground">The "{activity.data.name}" group was formed.</p>
                    </div>
                    <p className="text-sm text-muted-foreground ml-auto whitespace-nowrap">{timeAgo}</p>
                </div>
            )
        case 'sms-sent':
            return (
                 <div key={activity.id} className="flex items-center gap-4">
                    <div className="bg-secondary p-3 rounded-full"><MessageSquare className="h-5 w-5 text-primary"/></div>
                    <div>
                        <p className="font-semibold">Bulk SMS Sent</p>
                        <p className="text-sm text-muted-foreground">A message was sent to {activity.data.recipientCount} recipients.</p>
                    </div>
                    <p className="text-sm text-muted-foreground ml-auto whitespace-nowrap">{timeAgo}</p>
                </div>
            )
        default:
            return null;
    }
  }


  return (
    <div className="flex flex-col gap-8">
      <Card className="relative overflow-hidden">
        <Image src="https://picsum.photos/seed/church/1200/300" alt="Congregation" fill className="object-cover opacity-20" />
        <div className="relative p-8 bg-gradient-to-t from-background/80 via-background/50 to-transparent">
          <h1 className="text-4xl font-bold font-headline text-white">Welcome to Church Of Pentecost</h1>
          <p className="text-lg text-muted-foreground mt-2">Anaji English Assembly SMS Management System</p>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Stay connected with your congregation through our comprehensive SMS platform. Send messages, manage members, track attendance, and build stronger community bonds.
          </p>
        </div>
      </Card>

      { isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
                <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium"><Loader2 className="h-4 w-4 animate-spin"/></CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold"><Loader2 className="h-6 w-6 animate-spin"/></div>
                    </CardContent>
                </Card>
            ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Members</CardTitle>
                <Users2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{members?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Total members in the system</p>
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">SMS Sent Today</CardTitle>
                <Send className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{smsHistory?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Messages today</p>
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Groups</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{groups?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Ministry groups</p>
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Members</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{activeMembersCount}</div>
                <p className="text-xs text-muted-foreground">Members with active status</p>
            </CardContent>
            </Card>
      </div>
      )}


      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center gap-4">
              <MessageSquare className="h-8 w-8 text-primary" />
              <div>
                <CardTitle>Send Quick SMS</CardTitle>
                <CardDescription>Compose and send SMS to members</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
                <Link href="/dashboard/compose">Get Started</Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center gap-4">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <CardTitle>Manage Groups</CardTitle>
                <CardDescription>Create and manage ministry groups</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full">
                <Link href="/dashboard/groups">Get Started</Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center gap-4">
              <Users2 className="h-8 w-8 text-primary" />
              <div>
                <CardTitle>Manage Members</CardTitle>
                <CardDescription>Add or edit member details</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full">
                <Link href="/dashboard/members">Get Started</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Activity /> Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          { isLoading ? (
            <div className="flex justify-center items-center h-24">
                <Loader2 className="h-8 w-8 animate-spin"/>
            </div>
          ) : (
            <div className="space-y-6">
                {allActivities.length > 0 
                    ? allActivities.map(activity => renderActivity(activity)) 
                    : <p className="text-sm text-muted-foreground text-center py-10">No recent activity.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
