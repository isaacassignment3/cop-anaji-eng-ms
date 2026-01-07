'use client';

import { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  FileDown,
  Trash2,
  Pencil,
  Loader2,
  MoreHorizontal,
  Check,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  addDocumentNonBlocking,
  useUser,
  deleteDocumentNonBlocking,
} from '@/firebase';
import { collection, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import Link from 'next/link';

type AttendanceSession = {
  id: string;
  name: string;
  date: any;
  type: string;
  groupId: string;
  status: 'active' | 'completed';
  createdBy: string;
  creatorName: string;
  attendeeIds: string[];
};

type Group = {
  id: string;
  name: string;
};

type Member = {
    id: string;
    firstName: string;
    lastName: string;
    groupIds?: string[];
}

function CreateSessionDialog({ groups, onSessionCreated }: { groups: Group[], onSessionCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [groupId, setGroupId] = useState('');
  const [date, setDate] = useState<Date>();
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !type || !groupId || !date || !user) return;
    setIsSubmitting(true);

    try {
      const sessionsCol = collection(firestore, 'attendance');
      const sessionData = {
        name,
        type,
        groupId,
        date: serverTimestamp(date),
        status: 'active' as const,
        createdBy: user.uid,
        creatorName: user.displayName || 'Admin',
        attendeeIds: [],
        createdAt: serverTimestamp(),
      };
      await addDocumentNonBlocking(sessionsCol, sessionData);
      toast({ title: 'Session created successfully.' });
      onSessionCreated();
      setOpen(false);
      // Reset form
      setName('');
      setType('');
      setGroupId('');
      setDate(undefined);
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error creating session.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" /> New Session
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create New Attendance Session</DialogTitle>
            <DialogDescription>Fill in the details to start a new session.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Session Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Session Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="type"><SelectValue placeholder="Select type..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Meeting">Meeting</SelectItem>
                  <SelectItem value="Service">Service</SelectItem>
                  <SelectItem value="Event">Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="group">Group</Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger id="group"><SelectValue placeholder="Select group..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Members</SelectItem>
                  {groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin mr-2" />}
              Create Session
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteSessionDialog({ sessionId, onDeleted }: { sessionId: string, onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteDocumentNonBlocking(doc(firestore, 'attendance', sessionId));
      toast({ title: 'Session deleted' });
      onDeleted();
      setOpen(false);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error deleting session' });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
     <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="flex items-center w-full text-left p-2 text-sm text-destructive rounded-sm hover:bg-accent">
            <Trash2 className="mr-2 h-4 w-4" /> Delete
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure?</DialogTitle>
          <DialogDescription>This action cannot be undone. This will permanently delete the session.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting && <Loader2 className="animate-spin mr-2" />}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SessionCard({ session, getGroupName, getAttendanceStats, refetchSessions }: { session: AttendanceSession, getGroupName: (id: string) => string, getAttendanceStats: (session: AttendanceSession) => any, refetchSessions: () => void }) {
    const { presentCount, totalMembers, percentage } = getAttendanceStats(session);

    return (
        <Card>
            <CardHeader>
                <div className='flex justify-between items-start'>
                    <CardTitle className="text-base font-bold">{session.name}</CardTitle>
                    <Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>{session.status}</Badge>
                </div>
                <CardDescription className='text-xs'>{format(session.date.toDate(), 'PPP')} &middot; {getGroupName(session.groupId)}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{presentCount} / {totalMembers} Present</span>
                </div>
                 <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{percentage.toFixed(0)}%</span>
                </div>
            </CardContent>
            <CardContent>
                 <div className="flex justify-end gap-2">
                    <Button asChild variant="default" size="sm" className='w-full'><Link href={`/dashboard/attendance/${session.id}`}><Check className="mr-2 h-4 w-4"/> Mark Attendance</Link></Button>
                 </div>
            </CardContent>
        </Card>
    );
}

export default function AttendancePage() {
  const [search, setSearch] = useState('');
  const firestore = useFirestore();

  const sessionsQuery = useMemoFirebase(() => query(collection(firestore, 'attendance'), orderBy('date', 'desc')), [firestore]);
  const { data: sessions, isLoading: sessionsLoading, refetch: refetchSessions } = useCollection<AttendanceSession>(sessionsQuery);

  const groupsQuery = useMemoFirebase(() => collection(firestore, 'groups'), [firestore]);
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);

  const membersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: members, isLoading: membersLoading } = useCollection<Member>(membersQuery);

  const isLoading = sessionsLoading || groupsLoading || membersLoading;

  const filteredSessions = useMemo(() => {
    return sessions?.filter(session =>
      session.name.toLowerCase().includes(search.toLowerCase())
    ) || [];
  }, [sessions, search]);

  const getGroupName = (groupId: string) => {
    if (groupId === 'all') return 'All Members';
    return groups?.find(g => g.id === groupId)?.name || 'Unknown Group';
  }

  const getAttendanceStats = (session: AttendanceSession) => {
    const totalMembers = session.groupId === 'all'
      ? members?.length || 0
      : members?.filter(m => m.groupIds?.includes(session.groupId)).length || 0;
    
    const presentCount = session.attendeeIds?.length || 0;
    const percentage = totalMembers > 0 ? (presentCount / totalMembers) * 100 : 0;
    return { presentCount, totalMembers, percentage };
  }

  const avgAttendance = useMemo(() => {
    if (!sessions || sessions.length === 0 || !members || members.length === 0) return 0;
    
    const relevantSessions = sessions.filter(s => getAttendanceStats(s).totalMembers > 0);
    if(relevantSessions.length === 0) return 0;

    const totalPercentage = relevantSessions.reduce((acc, session) => acc + getAttendanceStats(session).percentage, 0);
    return totalPercentage / relevantSessions.length;
  }, [sessions, members]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <CalendarIcon className="h-8 w-8" />
          <h1 className="text-2xl font-bold font-headline">Attendance Management</h1>
        </div>
        <CreateSessionDialog groups={groups || []} onSessionCreated={refetchSessions} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card><CardHeader><CardTitle className="text-sm font-medium">Total Sessions</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{sessions?.length || 0}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm font-medium">Active Sessions</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{sessions?.filter(s => s.status === 'active').length || 0}</div></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm font-medium">Avg Attendance</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-green-500">{avgAttendance.toFixed(0)}%</div></CardContent></Card>
        <Card className="col-span-2 md:col-span-3 lg:col-span-2"><CardHeader><CardTitle className="text-sm font-medium">Total Members</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{members?.length || 0}</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full md:w-auto md:min-w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search sessions..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline"><CalendarIcon className="mr-2 h-4 w-4" /> Date Filter</Button>
                </PopoverTrigger>
                <PopoverContent><Calendar mode="single" /></PopoverContent>
              </Popover>
              <Button variant="outline"><FileDown className="mr-2 h-4 w-4" /> Export CSV</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="text-center h-24 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin mx-auto" /></div>
            ) : filteredSessions.length > 0 ? (
                <>
                <div className="hidden md:block">
                    <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Session</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Group</TableHead>
                        <TableHead>Attendance</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSessions.map((session) => {
                            const { presentCount, totalMembers, percentage } = getAttendanceStats(session);
                            return (
                            <TableRow key={session.id}>
                            <TableCell className="font-medium">{session.name}</TableCell>
                            <TableCell>{session.date?.toDate ? format(session.date.toDate(), 'dd/MM/yyyy') : 'N/A'}</TableCell>
                            <TableCell><Badge variant="outline">{session.type}</Badge></TableCell>
                            <TableCell>{getGroupName(session.groupId)}</TableCell>
                            <TableCell>
                                <div className="flex flex-col">
                                    <span>{presentCount}/{totalMembers}</span>
                                    <span className="text-xs text-muted-foreground">{percentage.toFixed(0)}% attendance</span>
                                </div>
                            </TableCell>
                            <TableCell><Badge variant={session.status === 'completed' ? 'default' : 'secondary'}>{session.status}</Badge></TableCell>
                            <TableCell>{session.creatorName || 'Admin'}</TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                    <Button asChild variant="outline" size="sm"><Link href={`/dashboard/attendance/${session.id}`}><Check className="mr-2 h-4 w-4"/> Mark</Link></Button>
                                    <DeleteSessionDialog sessionId={session.id} onDeleted={refetchSessions} />
                                </div>
                            </TableCell>
                            </TableRow>
                        )})}
                    </TableBody>
                    </Table>
                </div>
                <div className="grid md:hidden grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredSessions.map((session) => (
                        <SessionCard key={session.id} session={session} getGroupName={getGroupName} getAttendanceStats={getAttendanceStats} refetchSessions={refetchSessions} />
                    ))}
                </div>
              </>
            ) : (
                <div className="text-center h-24 flex items-center justify-center"><p>No sessions found.</p></div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
