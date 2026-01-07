'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowUpRight, MessageSquare, Users, CalendarCheck, TrendingUp, Users2, Send, Calendar as CalendarIcon, FileText, Settings2, History, Contact, Smile, Milestone, Pencil, Loader2 } from 'lucide-react';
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
};


export default function DashboardPage() {
  const firestore = useFirestore();

  const membersQuery = useMemoFirebase(
    () => query(collection(firestore, 'users'), orderBy('dateJoined', 'desc')),
    [firestore]
  );
  const { data: members, isLoading: membersLoading } = useCollection<Member>(membersQuery);

  const groupsQuery = useMemoFirebase(
    () => collection(firestore, 'groups'),
    [firestore]
  );
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);
  
  const isLoading = membersLoading || groupsLoading;

  const activeMembersCount = useMemo(
    () => members?.filter((m) => m.status === 'active').length || 0,
    [members]
  );
  
  const recentMembers = members?.slice(0, 2) || [];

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
                <div className="text-2xl font-bold">0</div>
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
            <Button className="w-full">Get Started</Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center gap-4">
              <CalendarCheck className="h-8 w-8 text-primary" />
              <div>
                <CardTitle>Mark Attendance</CardTitle>
                <CardDescription>Create attendance session</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="secondary" className="w-full">Get Started</Button>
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
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          { isLoading ? (
            <div className="flex justify-center items-center h-24">
                <Loader2 className="h-8 w-8 animate-spin"/>
            </div>
          ) : (
            <div className="space-y-4">
                {recentMembers.length > 0 ? recentMembers.map(member => (
                    <div key={member.id} className="flex justify-between items-center">
                        <div>
                            <p className="font-semibold">New Member Added</p>
                            <p className="text-sm text-muted-foreground">{member.firstName} {member.lastName} joined the system</p>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            {member.dateJoined ? formatDistanceToNow(member.dateJoined.toDate(), { addSuffix: true }) : ''}
                        </p>
                    </div>
                )) : <p className="text-sm text-muted-foreground text-center">No recent activity.</p>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
