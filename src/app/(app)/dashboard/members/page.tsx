'use client';

import { useState, useMemo } from 'react';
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
} from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

type Member = {
  id: string;
  username: string;
  email: string;
  phone?: string;
  dateJoined?: any; // firestore timestamp
  status?: 'active' | 'inactive';
  groupIds?: string[];
  gender?: 'male' | 'female' | 'other';
};

type Group = {
  id: string;
  name: string;
};


function MemberFormDialog({
  member,
  groups,
  onSave,
}: {
  member?: Member | null;
  groups: Group[];
  onSave: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    username: member?.username || '',
    email: member?.email || '',
    phone: member?.phone || '',
    status: member?.status || 'active',
    groupIds: member?.groupIds || [],
  });
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      // Reset form when opening
      setFormData({
        username: member?.username || '',
        email: member?.email || '',
        phone: member?.phone || '',
        status: member?.status || 'active',
        groupIds: member?.groupIds || [],
      });
    }
    setOpen(isOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (member) {
        // Update existing member
        const memberRef = doc(firestore, 'users', member.id);
        await updateDocumentNonBlocking(memberRef, formData);
        toast({ title: 'Member updated successfully' });
      } else {
        // Create new member
        const usersCol = collection(firestore, 'users');
        await addDocumentNonBlocking(usersCol, {
          ...formData,
          dateJoined: new Date().toISOString(),
        });
        toast({ title: 'Member added successfully' });
      }
      onSave();
      setOpen(false);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {member ? (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Pencil className="h-4 w-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Member
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{member ? 'Edit Member' : 'Add New Member'}</DialogTitle>
            <DialogDescription>
              {member
                ? 'Update the details for this member.'
                : 'Enter the details for the new member.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="username">Name</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={handleChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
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
            <div className="space-y-2">
              <Label>Groups</Label>
               <p className="text-sm text-muted-foreground">Group selection coming soon.</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteMemberDialog({ memberId }: { memberId: string }) {
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const memberRef = doc(firestore, 'users', memberId);
      await deleteDocumentNonBlocking(memberRef);
      toast({ title: 'Member deleted successfully' });
      setOpen(false);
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
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
          <Trash2 className="h-4 w-4" />
        </Button>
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


export default function MembersPage() {
  const [search, setSearch] = useState('');
  const firestore = useFirestore();

  const membersQuery = useMemoFirebase(
    () => collection(firestore, 'users'),
    [firestore]
  );
  const { data: members, isLoading: membersLoading } = useCollection<Member>(membersQuery);

  const groupsQuery = useMemoFirebase(
    () => collection(firestore, 'groups'),
    [firestore]
  );
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);
  
  const filteredMembers = useMemo(() => {
    return (
      members?.filter((member) =>
        member.username.toLowerCase().includes(search.toLowerCase())
      ) || []
    );
  }, [members, search]);
  
  const getGroupNames = (groupIds?: string[]) => {
      if (!groupIds || !groups) return [];
      return groupIds.map(id => groups.find(g => g.id === id)?.name).filter(Boolean) as string[];
  }

  const isLoading = membersLoading || groupsLoading;
  
  const activeMembersCount = useMemo(() => members?.filter(m => m.status === 'active').length || 0, [members]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Users className="h-8 w-8" />
          <h1 className="text-2xl font-bold font-headline">
            Members Management
          </h1>
        </div>
        <MemberFormDialog groups={groups || []} onSave={() => {}} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
            <div className="text-2xl font-bold text-green-500">{activeMembersCount}</div>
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
              <Select>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Genders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genders</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
               <Select>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Ages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ages</SelectItem>
                </SelectContent>
              </Select>
              <Select>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Groups" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Groups</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline">
                <FileDown className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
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
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                       <div className="flex justify-center items-center">
                         <Loader2 className="h-8 w-8 animate-spin" />
                       </div>
                    </TableCell>
                  </TableRow>
                ) : filteredMembers.length > 0 ? (
                  filteredMembers.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage
                              src={`https://picsum.photos/seed/${member.id}/40/40`}
                            />
                            <AvatarFallback>{member.username.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{member.username}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-sm">
                          {member.phone && (
                            <div className='flex items-center gap-2'>
                              <Phone className='h-3 w-3 text-muted-foreground'/>
                              <span>{member.phone}</span>
                            </div>
                          )}
                          <div className='flex items-center gap-2'>
                            <Mail className='h-3 w-3 text-muted-foreground'/>
                            <span>{member.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {getGroupNames(member.groupIds).map(name => 
                            <Badge key={name} variant="secondary">{name}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {member.dateJoined?.toDate
                          ? member.dateJoined.toDate().toLocaleDateString()
                          : member.dateJoined ? new Date(member.dateJoined).toLocaleDateString() : "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
                          {member.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                            <MemberFormDialog member={member} groups={groups || []} onSave={() => {}} />
                            <DeleteMemberDialog memberId={member.id} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center h-24">
                      No members found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
