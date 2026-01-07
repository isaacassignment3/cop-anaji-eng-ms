'use client';

import { useState, useMemo } from 'react';
import {
  History,
  Search,
  Loader2,
  FileText,
  Users,
  Calendar,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
} from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';


type SmsMessage = {
  id: string;
  content: string;
  sentAt: any;
  senderId: string;
  recipientCount: number;
  groupNames: string[];
  status: 'sent' | 'failed' | 'pending';
};

type User = {
    id: string;
    displayName: string;
}

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const firestore = useFirestore();

  const historyQuery = useMemoFirebase(() => query(collection(firestore, 'smsHistory'), orderBy('sentAt', 'desc')), [firestore]);
  const { data: messages, isLoading: historyLoading } = useCollection<SmsMessage>(historyQuery);

  const usersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
  
  const isLoading = historyLoading || usersLoading;

  const filteredMessages = useMemo(() => {
    return messages?.filter(message =>
      message.content.toLowerCase().includes(search.toLowerCase())
    ) || [];
  }, [messages, search]);

  const getSenderName = (senderId: string) => {
    return users?.find(u => u.id === senderId)?.displayName || 'Unknown';
  }
  
  const getSenderInitial = (senderId: string) => {
    const name = getSenderName(senderId);
    return name?.[0]?.toUpperCase() || '?';
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <History className="h-8 w-8" />
        <h1 className="text-2xl font-bold font-headline">SMS History</h1>
      </div>
      <p className="text-muted-foreground">
        View a log of all bulk SMS messages sent from the system.
      </p>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Sent Messages</CardTitle>
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search messages..." className="pl-8" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Message</TableHead>
                  <TableHead>Recipients</TableHead>
                  <TableHead>Groups</TableHead>
                  <TableHead>Sent By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={6} className="text-center h-40"><Loader2 className="h-8 w-8 animate-spin mx-auto" /></TableCell></TableRow>
                ) : filteredMessages.length > 0 ? (
                  filteredMessages.map(msg => (
                    <TableRow key={msg.id}>
                      <TableCell className="max-w-xs">
                        <p className="truncate font-medium">{msg.content}</p>
                      </TableCell>
                       <TableCell>
                        <div className="flex items-center gap-2">
                           <Users className="h-4 w-4 text-muted-foreground"/> {msg.recipientCount}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {msg.groupNames.map(name => <Badge key={name} variant="secondary">{name}</Badge>)}
                        </div>
                      </TableCell>
                       <TableCell>
                        <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                                <AvatarFallback>{getSenderInitial(msg.senderId)}</AvatarFallback>
                            </Avatar>
                            <span>{getSenderName(msg.senderId)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground"/>
                            {msg.sentAt?.toDate ? format(msg.sentAt.toDate(), 'dd/MM/yyyy HH:mm') : 'N/A'}
                        </div>
                      </TableCell>
                       <TableCell>
                        <Badge variant={msg.status === 'sent' ? 'default' : 'destructive'}>{msg.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={6} className="text-center h-40">No messages found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

    