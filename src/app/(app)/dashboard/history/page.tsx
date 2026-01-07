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

function MessageCard({ msg, getSenderInitial, getSenderName }: { msg: SmsMessage, getSenderInitial: (id: string) => string, getSenderName: (id: string) => string}) {
    return (
        <Card>
            <CardContent className="p-4 space-y-3">
                <p className="text-sm text-muted-foreground truncate">{msg.content}</p>
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>{msg.recipientCount} recipients</span>
                    </div>
                     <Badge variant={msg.status === 'sent' ? 'default' : 'destructive'}>{msg.status}</Badge>
                </div>
                 <div className="text-xs text-muted-foreground">
                    Sent on {msg.sentAt?.toDate ? format(msg.sentAt.toDate(), 'dd/MM/yy HH:mm') : 'N/A'} by {getSenderName(msg.senderId)}
                 </div>
            </CardContent>
        </Card>
    );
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
          {isLoading ? (
             <div className="text-center h-40 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin mx-auto" /></div>
          ) : filteredMessages.length > 0 ? (
            <>
                <div className="hidden md:block">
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
                        {filteredMessages.map(msg => (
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
                        ))}
                    </TableBody>
                    </Table>
                </div>
                <div className="grid md:hidden grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredMessages.map(msg => (
                        <MessageCard key={msg.id} msg={msg} getSenderInitial={getSenderInitial} getSenderName={getSenderName} />
                    ))}
                </div>
            </>
          ) : (
            <div className="text-center h-40 flex items-center justify-center"><p>No messages found.</p></div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
