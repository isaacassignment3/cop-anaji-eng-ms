'use client';

import { useState, useMemo } from 'react';
import {
  History,
  Search,
  Loader2,
  Users,
  Calendar,
  User,
  MoreHorizontal,
  Eye,
  Send,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  deleteDocumentNonBlocking,
} from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { format } from 'date-fns';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';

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
  firstName: string;
  lastName: string;
};

function ViewMessageDialog({ msg, senderName, open, onOpenChange }: { msg: SmsMessage, senderName: string, open: boolean, onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Message Details</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4 text-sm">
                    <p className="p-4 bg-muted rounded-md">{msg.content}</p>
                    <div className="grid grid-cols-2 gap-2">
                        <div><strong>Status:</strong> <Badge variant={msg.status === 'sent' ? 'default' : 'destructive'}>{msg.status}</Badge></div>
                        <div><strong>Recipients:</strong> {msg.recipientCount}</div>
                        <div><strong>Sent By:</strong> {senderName}</div>
                        <div><strong>Date:</strong> {msg.sentAt?.toDate ? format(msg.sentAt.toDate(), 'PPP p') : 'N/A'}</div>
                    </div>
                    <div>
                        <strong>Sent to Groups:</strong>
                        <div className="flex flex-wrap gap-1 mt-1">
                            {msg.groupNames.map(name => <Badge key={name} variant="secondary">{name}</Badge>)}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function DeleteMessageDialog({ messageId, onDeleted }: { messageId: string, onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteDocumentNonBlocking(doc(firestore, 'smsHistory', messageId));
      toast({ title: 'Message history deleted' });
      onDeleted();
      setOpen(false);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error deleting message' });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
     <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
         <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive w-full">
            <Trash2 className="mr-2 h-4 w-4" /> Delete
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure?</DialogTitle>
          <DialogDescription>This action cannot be undone. This will permanently delete this message log.</DialogDescription>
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

function MessageCard({ msg, getSenderName, onView, onResend, onDelete }: { msg: SmsMessage, getSenderName: (id: string) => string, onView: () => void, onResend: () => void, onDelete: () => void }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between pb-2">
                 <CardTitle className="text-sm font-medium">To: {msg.groupNames.join(', ')}</CardTitle>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6 -mt-2 -mr-2"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onSelect={onView}><Eye className="mr-2 h-4 w-4"/> View</DropdownMenuItem>
                        <DropdownMenuItem onSelect={onResend}><Send className="mr-2 h-4 w-4"/> Resend</DropdownMenuItem>
                        <DropdownMenuSeparator/>
                        <DropdownMenuItem onSelect={onDelete} className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
                <p className="text-sm text-muted-foreground line-clamp-2">{msg.content}</p>
                <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span>{msg.recipientCount} recipients</span>
                    </div>
                     <Badge variant={msg.status === 'sent' ? 'default' : 'destructive'}>{msg.status}</Badge>
                </div>
            </CardContent>
            <CardFooter className="text-xs text-muted-foreground pt-0">
                Sent on {msg.sentAt?.toDate ? format(msg.sentAt.toDate(), 'dd/MM/yy HH:mm') : 'N/A'} by {getSenderName(msg.senderId)}
            </CardFooter>
        </Card>
    );
}

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const [viewingMessage, setViewingMessage] = useState<SmsMessage | null>(null);
  const firestore = useFirestore();
  const { toast } = useToast();

  const historyQuery = useMemoFirebase(() => query(collection(firestore, 'smsHistory'), orderBy('sentAt', 'desc')), [firestore]);
  const { data: messages, isLoading: historyLoading, refetch: refetchHistory } = useCollection<SmsMessage>(historyQuery);

  const usersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
  
  const isLoading = historyLoading || usersLoading;

  const filteredMessages = useMemo(() => {
    return messages?.filter(message =>
      message.content.toLowerCase().includes(search.toLowerCase())
    ) || [];
  }, [messages, search]);

  const getSenderName = (senderId: string) => {
    const user = users?.find(u => u.id === senderId);
    if (!user) return 'Unknown';
    return `${user.firstName} ${user.lastName}`;
  }
  
  const getSenderInitial = (senderId: string) => {
    const user = users?.find(u => u.id === senderId);
    if (!user) return '?';
    return `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase();
  }

  const handleResend = (msg: SmsMessage) => {
    // This is a placeholder for actual resend logic
    toast({
        title: "Resend Clicked",
        description: `Resending message: "${msg.content.substring(0,20)}..."`
    })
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
                        <TableHead className="text-right">Actions</TableHead>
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
                             <TableCell className="text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onSelect={() => setViewingMessage(msg)}><Eye className="mr-2 h-4 w-4"/> View</DropdownMenuItem>
                                        <DropdownMenuItem onSelect={() => handleResend(msg)}><Send className="mr-2 h-4 w-4"/> Resend</DropdownMenuItem>
                                        <DropdownMenuSeparator/>
                                        <DeleteMessageDialog messageId={msg.id} onDeleted={refetchHistory} />
                                    </DropdownMenuContent>
                                </DropdownMenu>
                             </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                    </Table>
                </div>
                <div className="grid md:hidden grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredMessages.map(msg => (
                        <MessageCard 
                            key={msg.id}
                            msg={msg}
                            getSenderName={getSenderName} 
                            onView={() => setViewingMessage(msg)}
                            onResend={() => handleResend(msg)}
                            onDelete={() => {
                                // A bit of a hack to trigger the delete dialog from here
                                const button = document.getElementById(`delete-trigger-${msg.id}`);
                                button?.click();
                            }}
                        />
                    ))}
                    {/* Hidden delete dialogs for mobile cards */}
                    {filteredMessages.map(msg => (
                         <div key={`delete-${msg.id}`} className="hidden">
                            <DeleteMessageDialog messageId={msg.id} onDeleted={refetchHistory} />
                         </div>
                    ))}
                </div>
            </>
          ) : (
            <div className="text-center h-40 flex items-center justify-center"><p>No messages found.</p></div>
          )}
        </CardContent>
      </Card>
      {viewingMessage && <ViewMessageDialog msg={viewingMessage} senderName={getSenderName(viewingMessage.senderId)} open={!!viewingMessage} onOpenChange={() => setViewingMessage(null)} />}
    </div>
  );
}
