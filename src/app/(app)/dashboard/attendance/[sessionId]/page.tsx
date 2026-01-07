'use client';
import { notFound, useParams, useRouter } from 'next/navigation';
import { useDoc, useCollection, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc, collection, arrayUnion, arrayRemove, writeBatch } from 'firebase/firestore';
import { Loader2, ArrowLeft, UserCheck, UserX, Save, Users, Check } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type AttendanceSession = {
  id: string;
  name: string;
  groupId: string;
  attendeeIds: string[];
  status: 'active' | 'completed';
};

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  email: string;
  groupIds?: string[];
};

export default function MarkAttendancePage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const sessionRef = useMemoFirebase(() => doc(firestore, 'attendance', sessionId), [firestore, sessionId]);
  const { data: session, isLoading: sessionLoading } = useDoc<AttendanceSession>(sessionRef);

  const membersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: allMembers, isLoading: membersLoading } = useCollection<Member>(membersQuery);
  
  const [markedAttendance, setMarkedAttendance] = useState<Set<string>>(new Set());

  useMemo(() => {
    if (session?.attendeeIds) {
      setMarkedAttendance(new Set(session.attendeeIds));
    }
  }, [session]);
  
  const sessionMembers = useMemo(() => {
    if (!allMembers || !session) return [];
    if (session.groupId === 'all') return allMembers;
    return allMembers.filter(member => member.groupIds?.includes(session.groupId));
  }, [allMembers, session]);

  const isLoading = sessionLoading || membersLoading;
  
  const handleToggleAttendance = (memberId: string) => {
    setMarkedAttendance(prev => {
        const newSet = new Set(prev);
        if (newSet.has(memberId)) {
            newSet.delete(memberId);
        } else {
            newSet.add(memberId);
        }
        return newSet;
    });
  };
  
  const handleSaveAttendance = async () => {
    if (!session) return;
    setIsSubmitting(true);
    
    // Determine who was added and who was removed
    const originalAttendees = new Set(session.attendeeIds);
    const currentAttendees = markedAttendance;

    const toAdd = [...currentAttendees].filter(id => !originalAttendees.has(id));
    const toRemove = [...originalAttendees].filter(id => !currentAttendees.has(id));
    
    if (toAdd.length > 0) {
      await updateDocumentNonBlocking(sessionRef, { attendeeIds: arrayUnion(...toAdd) });
    }
    
    if (toRemove.length > 0) {
       await updateDocumentNonBlocking(sessionRef, { attendeeIds: arrayRemove(...toRemove) });
    }
    
    toast({ title: "Attendance Saved!", description: "The attendance record has been updated." });
    setIsSubmitting(false);
  };
  
  const handleCompleteSession = async () => {
     if (!session) return;
     setIsSubmitting(true);
     try {
       await handleSaveAttendance();
       await updateDocumentNonBlocking(sessionRef, { status: 'completed' });
       toast({ title: 'Session Completed', description: 'This attendance session is now closed.' });
       router.push('/dashboard/attendance');
     } catch (error) {
       console.error("Failed to complete session:", error);
       toast({ variant: 'destructive', title: 'Error', description: 'Could not complete the session.' });
     } finally {
       setIsSubmitting(false);
     }
  };


  if (isLoading) {
    return <div className="flex h-full items-center justify-center"><Loader2 className="h-16 w-16 animate-spin" /></div>;
  }
  
  if (!session) {
    notFound();
  }

  const presentCount = markedAttendance.size;
  const absentCount = sessionMembers.length - presentCount;
  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <Button asChild variant="ghost" className="self-start -ml-4">
        <Link href="/dashboard/attendance"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Sessions</Link>
      </Button>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-bold font-headline">{session.name}</CardTitle>
              <CardDescription>Mark attendance for this session.</CardDescription>
            </div>
            <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>{session.status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
            {session.status === 'completed' && (
                <Alert variant="default" className="mb-6">
                    <Check className="h-4 w-4" />
                    <AlertTitle>Session Completed</AlertTitle>
                    <AlertDescription>This session is closed. No further changes can be made.</AlertDescription>
                </Alert>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <Card className="flex items-center p-4">
                    <Users className="h-6 w-6 mr-4 text-muted-foreground" />
                    <div>
                        <p className="text-2xl font-bold">{sessionMembers.length}</p>
                        <p className="text-sm text-muted-foreground">Total Members</p>
                    </div>
                </Card>
                 <Card className="flex items-center p-4">
                    <UserCheck className="h-6 w-6 mr-4 text-green-500" />
                    <div>
                        <p className="text-2xl font-bold">{presentCount}</p>
                        <p className="text-sm text-muted-foreground">Present</p>
                    </div>
                </Card>
                 <Card className="flex items-center p-4">
                    <UserX className="h-6 w-6 mr-4 text-red-500" />
                    <div>
                        <p className="text-2xl font-bold">{absentCount}</p>
                        <p className="text-sm text-muted-foreground">Absent</p>
                    </div>
                </Card>
            </div>

            <div className="space-y-2">
                {sessionMembers.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors">
                        <div className="flex items-center gap-3">
                            <Avatar>
                                <AvatarImage src={member.profileImageUrl || `https://placehold.co/40x40/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`} />
                                <AvatarFallback>{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-medium">{member.firstName} {member.lastName}</p>
                                <p className="text-xs text-muted-foreground">{member.email}</p>
                            </div>
                        </div>
                        <Checkbox 
                           checked={markedAttendance.has(member.id)}
                           onCheckedChange={() => handleToggleAttendance(member.id)}
                           disabled={session.status === 'completed' || isSubmitting}
                           className="w-6 h-6"
                        />
                    </div>
                ))}
            </div>
        </CardContent>
      </Card>

      {session.status === 'active' && (
        <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleSaveAttendance} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2"/>}
                Save Progress
            </Button>
            <Button onClick={handleCompleteSession} disabled={isSubmitting}>
                 {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <Check className="mr-2"/>}
                Complete Session
            </Button>
        </div>
      )}
    </div>
  );
}
