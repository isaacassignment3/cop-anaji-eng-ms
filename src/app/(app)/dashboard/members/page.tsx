'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  MoreHorizontal,
  Plus,
  Search,
  Users,
  FileDown,
  Trash2,
  Pencil,
  Phone,
  Mail,
  Loader2,
  ChevronDown,
  Info,
  Calendar,
  Briefcase,
  MapPin,
  HeartHandshake,
  Send,
  User,
} from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  useUser,
} from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { format, parseISO } from 'date-fns';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { ScrollArea } from '@/components/ui/scroll-area';


type EmergencyContact = {
  fullName?: string;
  relationship?: string;
  phone?: string;
};

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  email: string;
  phone?: string;
  dateJoined?: any; // firestore timestamp
  status?: 'active' | 'inactive';
  groupIds?: string[];
  gender?: 'male' | 'female' | 'other';
  location?: string;
  occupation?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  emergencyContact?: EmergencyContact;
};

type Group = {
  id: string;
  name: string;
};

function MemberForm({
  member,
  groups,
  onSave,
  onClose,
}: {
  member?: Member | null;
  groups: Group[];
  onSave: () => void;
  onClose: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const initialFormData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    profileImageUrl: '',
    status: 'active' as 'active' | 'inactive',
    groupIds: [] as string[],
    gender: 'other' as 'male' | 'female' | 'other',
    location: '',
    occupation: '',
    dateOfBirth: '',
    emergencyContact_fullName: '',
    emergencyContact_relationship: '',
    emergencyContact_phone: '',
  };
  
  const [formData, setFormData] = useState(initialFormData);
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [dob, setDob] = useState({ day: '', month: '', year: '' });

  useEffect(() => {
    if (member) {
      const [year, month, day] = (member.dateOfBirth || '').split('-');
      setDob({ year: year || '', month: month || '', day: day || '' });
      setFormData({
          firstName: member.firstName || '',
          lastName: member.lastName || '',
          email: member.email || '',
          phone: member.phone || '',
          profileImageUrl: member.profileImageUrl || '',
          status: member.status || 'active',
          groupIds: member.groupIds || [],
          gender: member.gender || 'other',
          location: member.location || '',
          occupation: member.occupation || '',
          dateOfBirth: member.dateOfBirth || '',
          emergencyContact_fullName: member.emergencyContact?.fullName || '',
          emergencyContact_relationship: member.emergencyContact?.relationship || '',
          emergencyContact_phone: member.emergencyContact?.phone || '',
      });
    } else {
      setFormData(initialFormData);
      setDob({ day: '', month: '', year: ''});
    }
  }, [member]);
  
  useEffect(() => {
    if (dob.year && dob.month && dob.day) {
        const formattedDate = `${dob.year}-${dob.month.padStart(2, '0')}-${dob.day.padStart(2, '0')}`;
        setFormData(prev => ({...prev, dateOfBirth: formattedDate}));
    }
  }, [dob]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const { 
        emergencyContact_fullName, 
        emergencyContact_relationship, 
        emergencyContact_phone,
        ...memberData 
    } = formData;
    
    const dataToSave = {
        ...memberData,
        groupIds: formData.groupIds,
        emergencyContact: {
            fullName: emergencyContact_fullName,
            relationship: emergencyContact_relationship,
            phone: emergencyContact_phone
        }
    };

    try {
      if (member) {
        const memberRef = doc(firestore, 'users', member.id);
        await updateDocumentNonBlocking(memberRef, dataToSave);
        toast({ title: 'Member updated successfully' });
      } else {
        const usersCol = collection(firestore, 'users');
        const docData = {
          ...dataToSave,
          dateJoined: serverTimestamp(),
        };
        const docRef = await addDocumentNonBlocking(usersCol, docData);
        if(docRef) {
          const memberRef = doc(firestore, 'users', docRef.id);
          await updateDocumentNonBlocking(memberRef, { id: docRef.id });
        }
        toast({ title: 'Member added successfully' });
      }
      onSave();
      onClose();
    } catch (error) {
      console.error('Failed to save member:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to save member details.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };
  
  const handleDobChange = (part: 'day' | 'month' | 'year', value: string) => {
    setDob(prev => ({...prev, [part]: value}));
  };

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    { value: '01', label: 'Jan' }, { value: '02', label: 'Feb' }, { value: '03', label: 'Mar' },
    { value: '04', label: 'Apr' }, { value: '05', label: 'May' }, { value: '06', label: 'Jun' },
    { value: '07', label: 'Jul' }, { value: '08', label: 'Aug' }, { value: '09', label: 'Sep' },
    { value: '10', label: 'Oct' }, { value: '11', label: 'Nov' }, { value: '12', label: 'Dec' },
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
        <DialogHeader className="p-4 border-b shrink-0">
          <DialogTitle>{member ? 'Edit Member' : 'Add New Member'}</DialogTitle>
          <DialogDescription>
            {member ? 'Update the details for this member.' : 'Enter the details for the new member.'}
          </DialogDescription>
        </DialogHeader>
      <ScrollArea className="flex-grow min-h-0">
        <div className="p-4 grid gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input id="firstName" value={formData.firstName} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input id="lastName" value={formData.lastName} onChange={handleChange} required />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="profileImageUrl">Profile Image URL</Label>
              <Input id="profileImageUrl" value={formData.profileImageUrl} onChange={handleChange} placeholder="https://placehold.co/100x100"/>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={formData.email} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" type="tel" value={formData.phone} onChange={handleChange} placeholder="+233..."/>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={formData.gender} onValueChange={(value: 'male' | 'female' | 'other') => setFormData((p) => ({ ...p, gender: value }))}>
                        <SelectTrigger id="gender"><SelectValue placeholder="Select gender" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <div className="flex gap-2">
                        <Select value={String(dob.day)} onValueChange={(v) => handleDobChange('day', v)}>
                            <SelectTrigger><SelectValue placeholder="Day" /></SelectTrigger>
                            <SelectContent>{days.map(d => <SelectItem key={d} value={String(d)}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                        <Select value={String(dob.month)} onValueChange={(v) => handleDobChange('month', v)}>
                            <SelectTrigger><SelectValue placeholder="Month" /></SelectTrigger>
                            <SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                        </Select>
                        <Select value={String(dob.year)} onValueChange={(v) => handleDobChange('year', v)}>
                            <SelectTrigger><SelectValue placeholder="Year" /></SelectTrigger>
                            <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="occupation">Occupation</Label>
                    <Input id="occupation" value={formData.occupation} onChange={handleChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="location">Location / GPS Address</Label>
                    <Input id="location" value={formData.location} onChange={handleChange} />
                </div>
            </div>

            <div className="space-y-2">
              <Label>Groups</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal">
                    <span className="truncate">
                      {formData.groupIds.length > 0 
                      ? groups.filter(g => formData.groupIds.includes(g.id)).map(g => g.name).join(', ')
                      : "Select groups"}
                    </span>
                    <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                  <div className="p-2 space-y-1">
                    {groups.map(group => (
                        <Label key={group.id} className="flex items-center gap-2 font-normal p-2 rounded-md hover:bg-accent">
                            <Checkbox 
                                checked={formData.groupIds.includes(group.id)}
                                onCheckedChange={(checked) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        groupIds: checked ? [...prev.groupIds, group.id] : prev.groupIds.filter(id => id !== group.id)
                                    }))
                                }}
                            />
                            {group.name}
                        </Label>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            
            <div>
                <Label>Emergency Contact</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2 border p-4 rounded-lg">
                    <div className="space-y-2">
                        <Label htmlFor="emergencyContact_fullName" className="text-xs">Full Name</Label>
                        <Input id="emergencyContact_fullName" value={formData.emergencyContact_fullName} onChange={handleChange}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="emergencyContact_relationship" className="text-xs">Relationship</Label>
                        <Input id="emergencyContact_relationship" value={formData.emergencyContact_relationship} onChange={handleChange}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="emergencyContact_phone" className="text-xs">Phone Number</Label>
                        <Input id="emergencyContact_phone" type="tel" value={formData.emergencyContact_phone} onChange={handleChange}/>
                    </div>
                </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value : 'active' | 'inactive') =>
                  setFormData((p) => ({ ...p, status: value }))
                }
              >
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
      </ScrollArea>
      <DialogFooter className="p-4 border-t shrink-0">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="animate-spin" /> : 'Save Member'}
          </Button>
        </DialogFooter>
    </form>
  )
}


function MemberFormDialog({
  member,
  groups,
  onSave,
  trigger
}: {
  member?: Member | null;
  groups: Group[];
  onSave: () => void;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  const handleSave = () => {
    onSave();
    setOpen(false);
  }
  
  useEffect(() => {
    if(member && trigger === null) {
      setOpen(true);
    }
  }, [member, trigger])

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen && member && trigger === null) {
        onSave(); // This is a bit of a hack to reset the editingMember state in parent
    }
  };


  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="max-h-[90vh] flex flex-col">
          <MemberForm member={member} groups={groups} onSave={handleSave} onClose={() => setOpen(false)} />
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-3xl p-0 max-h-[90vh] flex flex-col">
         <MemberForm member={member} groups={groups} onSave={handleSave} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function DeleteMemberDialog({ memberId, onDeleted }: { memberId: string, onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteDocumentNonBlocking(doc(firestore, 'users', memberId));
      toast({ title: 'Member deleted successfully' });
      setOpen(false);
      onDeleted();
    } catch (error) {
      console.error('Failed to delete member:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to delete member.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
         <div className="text-destructive w-full text-left p-2 rounded-sm text-sm hover:bg-accent flex items-center">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you sure?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the
            member from your records.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? <Loader2 className="animate-spin" /> : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ViewMemberDialog({ open, onOpenChange, member, groups }: { open: boolean, onOpenChange: (open: boolean) => void, member: Member; groups: Group[] }) {
    const getGroupNames = (groupIds?: string[]) => {
      if (!groupIds || !groups) return 'N/A';
      return groupIds.map(id => groups.find(g => g.id === id)?.name).filter(Boolean).join(', ') || 'No groups';
    };
    
    const isMobile = useIsMobile();
    const getInitials = (firstName?: string, lastName?: string) => {
      return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
    }

    const content = (
        <>
            {isMobile && (
                 <DrawerHeader>
                    <DrawerTitle>Member Details</DrawerTitle>
                </DrawerHeader>
            )}
            {!isMobile && (
                <DialogHeader>
                    <DialogTitle>Member Details</DialogTitle>
                </DialogHeader>
            )}
            <div className="max-h-[70vh] overflow-y-auto p-4">
                <div className="flex flex-col items-center gap-4 py-4">
                    <Avatar className="h-24 w-24">
                    <AvatarImage src={member.profileImageUrl || `https://placehold.co/100x100/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`} />
                    <AvatarFallback>{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                    <h2 className="text-2xl font-bold">{member.firstName} {member.lastName}</h2>
                    <p className="text-muted-foreground">{member.email}</p>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{member.phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md col-span-1 sm:col-span-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{getGroupNames(member.groupIds)}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <Info className="h-4 w-4 text-muted-foreground" />
                        <span className="capitalize">{member.gender || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{member.dateOfBirth ? format(parseISO(member.dateOfBirth), 'do MMMM, yyyy') : 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                        <span>{member.occupation || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{member.location || 'N/A'}</span>
                    </div>
                </div>
                <div className="mt-4">
                    <h3 className="font-semibold mb-2 flex items-center gap-2"><HeartHandshake className="h-4 w-4"/>Emergency Contact</h3>
                    <div className="p-4 border rounded-lg space-y-2 text-sm">
                        <p><strong>Name:</strong> {member.emergencyContact?.fullName || 'N/A'}</p>
                        <p><strong>Relationship:</strong> {member.emergencyContact?.relationship || 'N/A'}</p>
                        <p><strong>Phone:</strong> {member.emergencyContact?.phone || 'NA'}</p>
                    </div>
                </div>
            </div>
             {isMobile ? (
                <DrawerFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DrawerFooter>
            ) : (
                 <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
                </DialogFooter>
            )}
        </>
    );

    if (isMobile) {
        return (
            <Drawer open={open} onOpenChange={onOpenChange}>
                <DrawerContent>{content}</DrawerContent>
            </Drawer>
        )
    }
  
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  function SendSmsDialog({ member, children, open, onOpenChange }: { member: Member | null, children: React.ReactNode, open: boolean, onOpenChange: (open: boolean) => void }) {
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const firestore = useFirestore();
    const { user } = useUser();
    const { toast } = useToast();
    
    useEffect(() => {
        if(member) {
            setMessage(`Hi ${member.firstName}, `);
        }
    }, [member]);
  
    const handleSendSms = async () => {
      if (!message || !member?.phone || !user) {
        toast({ variant: 'destructive', title: 'Missing Information', description: 'Message is empty or member has no phone number.' });
        return;
      }
      setIsSubmitting(true);
  
      try {
        const historyCol = collection(firestore, 'smsHistory');
        await addDocumentNonBlocking(historyCol, {
          content: message,
          sentAt: serverTimestamp(),
          senderId: user.uid,
          recipientCount: 1,
          groupNames: [`Individual: ${member.firstName} ${member.lastName}`],
          status: 'sent',
        });
  
        toast({ title: 'SMS Sent!', description: `Message sent to ${member.firstName}.` });
        onOpenChange(false);
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to send SMS.' });
        console.error(error);
      } finally {
        setIsSubmitting(false);
      }
    };
    
    if (!member) return null;
  
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send SMS to {member.firstName}</DialogTitle>
            <DialogDescription>
              Sending message to {member.phone}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="message-text">Message</Label>
            <Textarea 
              id="message-text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={5}
              placeholder="Type your message..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSendSms} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin mr-2" />}
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

function MemberCard({ member, getGroupNames, onEdit, onView, onDelete, onSendSms }: { member: Member, getGroupNames: (ids?: string[]) => string[], onEdit: () => void, onView: () => void, onDelete: () => void, onSendSms: () => void }) {
    const getInitials = (firstName?: string, lastName?: string) => {
      return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
    }
    return (
        <Card>
            <CardContent className="p-4 flex gap-4">
                 <Avatar>
                    <AvatarImage
                    src={member.profileImageUrl || `https://placehold.co/40x40/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`}
                    alt={`${member.firstName} ${member.lastName}`}
                    />
                    <AvatarFallback>
                    {getInitials(member.firstName, member.lastName)}
                    </AvatarFallback>
                </Avatar>
                <div className="flex-grow">
                    <p className="font-bold">{member.firstName} {member.lastName}</p>
                    <p className="text-sm text-muted-foreground">{member.email}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                        {getGroupNames(member.groupIds).map(name => <Badge key={name} variant="secondary">{name}</Badge>)}
                    </div>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={onView}><User className="mr-2 h-4 w-4" /> View</DropdownMenuItem>
                        <DropdownMenuItem onSelect={onEdit}><Pencil className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem>
                        <DropdownMenuItem onSelect={onSendSms}><Send className="mr-2 h-4 w-4" /> Send SMS</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={onDelete} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </CardContent>
        </Card>
    );
}

export default function MembersPage() {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const firestore = useFirestore();

  const membersQuery = useMemoFirebase(
    () => collection(firestore, 'users'),
    [firestore]
  );
  const { data: members, isLoading: membersLoading, refetch: refetchMembers } = useCollection<Member>(membersQuery);

  const groupsQuery = useMemoFirebase(
    () => collection(firestore, 'groups'),
    [firestore]
  );
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);

  const [viewingMember, setViewingMember] = useState<Member | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const [smsMember, setSmsMember] = useState<Member | null>(null);

  const filteredMembers = useMemo(() => {
    return members?.filter(member => {
      const nameMatch = `${member.firstName} ${member.lastName}`.toLowerCase().includes(search.toLowerCase());
      const genderMatch = genderFilter === 'all' || member.gender === genderFilter;
      const groupMatch = groupFilter === 'all' || member.groupIds?.includes(groupFilter);
      return nameMatch && genderMatch && groupMatch;
    }) || [];
  }, [members, search, genderFilter, groupFilter]);

  const getGroupNames = (groupIds?: string[]) => {
    if (!groupIds || !groups) return [];
    return groupIds
      .map((id) => groups.find((g) => g.id === id)?.name)
      .filter(Boolean) as string[];
  };

  const isLoading = membersLoading || groupsLoading;

  const activeMembersCount = useMemo(
    () => members?.filter((m) => m.status === 'active').length || 0,
    [members]
  );
  
  const handleEdit = (member: Member) => {
    setEditingMember(member);
  }
  
  const handleResetEditing = () => {
    setEditingMember(null);
    refetchMembers();
  }

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Users className="h-8 w-8" />
          <h1 className="text-2xl font-bold font-headline">
            Members Management
          </h1>
        </div>
        <MemberFormDialog member={null} groups={groups || []} onSave={refetchMembers} trigger={<Button><Plus className="mr-2 h-4 w-4" /> Add Member</Button>} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{members?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Active Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">
              {activeMembersCount}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Groups</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groups?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full md:w-auto md:min-w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search members..."
                className="pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={genderFilter} onValueChange={setGenderFilter}>
                <SelectTrigger className="w-full sm:w-auto">
                  <SelectValue placeholder="All Genders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genders</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
              <Select value={groupFilter} onValueChange={setGroupFilter}>
                <SelectTrigger className="w-full sm:w-auto">
                  <SelectValue placeholder="All Groups" />
                </SelectTrigger>
                <SelectContent>
                   <SelectItem value="all">All Groups</SelectItem>
                    {groups?.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline">
                <FileDown className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
                {isLoading ? (
                     <div className="text-center h-24 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : filteredMembers.length > 0 ? (
                <>
                    <div className="hidden md:block">
                        <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Contact</TableHead>
                            <TableHead>Group</TableHead>
                            <TableHead>Date Joined</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredMembers.map((member) => (
                                <TableRow key={member.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage
                                        src={member.profileImageUrl || `https://placehold.co/40x40/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`}
                                        alt={`${member.firstName} ${member.lastName}`}
                                        />
                                        <AvatarFallback>
                                        {getInitials(member.firstName, member.lastName)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="font-medium">{`${member.firstName || ''} ${member.lastName || ''}`}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col gap-1 text-sm">
                                    {member.phone && (
                                        <div className="flex items-center gap-2">
                                        <Phone className="h-3 w-3 text-muted-foreground" />
                                        <span>{member.phone}</span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <Mail className="h-3 w-3 text-muted-foreground" />
                                        <span>{member.email}</span>
                                    </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                    {getGroupNames(member.groupIds).map((name) => (
                                        <Badge key={name} variant="secondary">
                                        {name}
                                        </Badge>
                                    ))}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {member.dateJoined?.toDate
                                    ? member.dateJoined.toDate().toLocaleDateString()
                                    : member.dateJoined
                                    ? new Date(member.dateJoined).toLocaleDateString()
                                    : 'N/A'}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                    variant={
                                        member.status === 'active' ? 'default' : 'secondary'
                                    }
                                    >
                                    {member.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-8 w-8 p-0">
                                                <span className="sr-only">Open menu</span>
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onSelect={() => setViewingMember(member)}>
                                                <User className="mr-2 h-4 w-4" /> View Details
                                            </DropdownMenuItem>
                                             <MemberFormDialog member={member} groups={groups || []} onSave={refetchMembers} trigger={
                                                <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 w-full">
                                                    <Pencil className="mr-2 h-4 w-4" /> Edit
                                                </div>}
                                            />
                                            <SendSmsDialog member={member} open={smsMember?.id === member.id} onOpenChange={(isOpen) => setSmsMember(isOpen ? member : null)}>
                                                <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 w-full">
                                                    <Send className="mr-2 h-4 w-4" /> Send SMS
                                                </div>
                                            </SendSmsDialog>
                                            <DropdownMenuSeparator />
                                            <DeleteMemberDialog memberId={member.id} onDeleted={refetchMembers} />
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        </Table>
                    </div>
                     <div className="grid md:hidden grid-cols-1 sm:grid-cols-2 gap-4">
                        {filteredMembers.map((member) => (
                            <MemberCard 
                                key={member.id} 
                                member={member} 
                                getGroupNames={getGroupNames}
                                onView={() => setViewingMember(member)}
                                onEdit={() => handleEdit(member)}
                                onDelete={() => setDeletingMember(member)}
                                onSendSms={() => setSmsMember(member)}
                            />
                        ))}
                    </div>

                    {editingMember && <MemberFormDialog member={editingMember} groups={groups || []} onSave={handleResetEditing} trigger={null} />}
                    {deletingMember && <DeleteMemberDialog memberId={deletingMember.id} onDeleted={() => { refetchMembers(); setDeletingMember(null)}} />}
                    <SendSmsDialog member={smsMember} open={!!smsMember} onOpenChange={(isOpen) => setSmsMember(isOpen ? smsMember : null)}><></></SendSmsDialog>
                </>
                ) : (
                    <div className="text-center h-24 flex items-center justify-center">
                        <p>No members found.</p>
                    </div>
                )}
                {viewingMember && <ViewMemberDialog open={!!viewingMember} onOpenChange={() => setViewingMember(null)} member={viewingMember} groups={groups || []} />}
        </CardContent>
      </Card>
    </div>
  );
}
