'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Search,
  LayoutGrid,
  List,
  Plus,
  Pencil,
  UserPlus,
  Send,
  Loader2,
  X,
} from 'lucide-react';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
} from '@/firebase';
import { collection, doc, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useIsMobile } from '@/hooks/use-mobile';
import { Drawer, DrawerContent, DrawerTrigger, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from '@/components/ui/drawer';

type Group = {
  id: string;
  name: string;
  description: string;
  createdAt: any;
  memberIds?: string[];
}

type Member = {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl?: string;
    email: string;
    groupIds?: string[];
}


function NewGroupDialog({ onGroupCreated, children }: { onGroupCreated: () => void, children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firestore = useFirestore();
  const isMobile = useIsMobile();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !description) return;
    setIsSubmitting(true);

    const groupsCol = collection(firestore, 'groups');
    await addDocumentNonBlocking(groupsCol, {
      name,
      description,
      createdAt: serverTimestamp(),
      memberIds: [],
    });
    
    setIsSubmitting(false);
    setName('');
    setDescription('');
    setOpen(false);
    onGroupCreated();
  };
  
  const DialogComponent = isMobile ? Drawer : Dialog;
  const DialogContentComponent = isMobile ? DrawerContent : DialogContent;
  const DialogHeaderComponent = isMobile ? DrawerHeader : DialogHeader;
  const DialogTitleComponent = isMobile ? DrawerTitle : DialogTitle;
  const DialogDescriptionComponent = isMobile ? DrawerDescription : DialogDescription;
  const DialogFooterComponent = isMobile ? DrawerFooter : DialogFooter;

  return (
    <DialogComponent open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContentComponent>
        <form onSubmit={handleSubmit}>
          <DialogHeaderComponent>
            <DialogTitleComponent>Create New Group</DialogTitleComponent>
            <DialogDescriptionComponent>
              Add a new group or ministry to your church.
            </DialogDescriptionComponent>
          </DialogHeaderComponent>
          <div className="grid gap-4 p-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className={isMobile ? '' : 'text-right'}>
                Name
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="col-span-4 sm:col-span-3"
                placeholder="e.g. Youth Ministry"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className={isMobile ? '' : 'text-right'}>
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="col-span-4 sm:col-span-3"
                placeholder="A brief description of the group."
                required
              />
            </div>
          </div>
          <DialogFooterComponent>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Group
            </Button>
          </DialogFooterComponent>
        </form>
      </DialogContentComponent>
    </Dialog>
  );
}

function ManageMembersDialog({ group, members, onMembersUpdated, children }: { group: Group, members: Member[], onMembersUpdated: () => void, children: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const firestore = useFirestore();
    const { toast } = useToast();
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const isMobile = useIsMobile();

    useEffect(() => {
        if (open) {
            setSelectedMemberIds(group.memberIds || []);
        }
    }, [open, group.memberIds]);

    const filteredMembers = members.filter(member => 
        `${member.firstName} ${member.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleMemberToggle = async (memberId: string, isSelected: boolean) => {
        setIsSubmitting(true);
        const groupRef = doc(firestore, 'groups', group.id);
        const memberRef = doc(firestore, 'users', memberId);

        try {
            if (isSelected) {
                await updateDocumentNonBlocking(groupRef, { memberIds: arrayUnion(memberId) });
                await updateDocumentNonBlocking(memberRef, { groupIds: arrayUnion(group.id) });
                setSelectedMemberIds(prev => [...prev, memberId]);
            } else {
                await updateDocumentNonBlocking(groupRef, { memberIds: arrayRemove(memberId) });
                await updateDocumentNonBlocking(memberRef, { groupIds: arrayRemove(group.id) });
                setSelectedMemberIds(prev => prev.filter(id => id !== memberId));
            }
            onMembersUpdated(); // refetch data
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error updating membership.' });
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const DialogComponent = isMobile ? Drawer : Dialog;
    const DialogContentComponent = isMobile ? DrawerContent : DialogContent;
    const DialogHeaderComponent = isMobile ? DrawerHeader : DialogHeader;
    const DialogTitleComponent = isMobile ? DrawerTitle : DialogTitle;
    const DialogDescriptionComponent = isMobile ? DrawerDescription : DialogDescription;
    const DialogFooterComponent = isMobile ? DrawerFooter : DialogFooter;
    const getInitials = (firstName?: string, lastName?: string) => {
      return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
    }

    return (
        <DialogComponent open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContentComponent className="sm:max-w-md">
                <DialogHeaderComponent>
                    <DialogTitleComponent>Manage Members for {group.name}</DialogTitleComponent>
                    <DialogDescriptionComponent>
                        Add or remove members from this group.
                    </DialogDescriptionComponent>
                </DialogHeaderComponent>
                <div className="relative my-4 px-4 sm:px-0">
                    <Search className="absolute left-6 sm:left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search members..." 
                        className="pl-8" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto px-4 sm:px-0">
                    {filteredMembers.map(member => (
                        <div key={member.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-accent">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                     <AvatarImage src={member.profileImageUrl || `https://placehold.co/32x32/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`} />
                                     <AvatarFallback>{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                                </Avatar>
                                <span>{member.firstName} {member.lastName}</span>
                            </div>
                            <Checkbox 
                                checked={selectedMemberIds.includes(member.id)}
                                onCheckedChange={(checked) => handleMemberToggle(member.id, !!checked)}
                                disabled={isSubmitting}
                            />
                        </div>
                    ))}
                </div>
                 <DialogFooterComponent>
                    <Button className="w-full" variant="secondary" onClick={() => setOpen(false)}>Done</Button>
                </DialogFooterComponent>
            </DialogContentComponent>
        </DialogComponent>
    );
}

export default function GroupsPage() {
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const firestore = useFirestore();

  const groupsQuery = useMemoFirebase(
    () => collection(firestore, 'groups'),
    [firestore]
  );
  const { data: groups, isLoading: groupsLoading, refetch: refetchGroups } = useCollection<Group>(groupsQuery);
  
  const membersQuery = useMemoFirebase(
    () => collection(firestore, 'users'),
    [firestore]
  );
  const { data: members, isLoading: membersLoading, refetch: refetchMembers } = useCollection<Member>(membersQuery);

  const filteredGroups =
    groups?.filter((group) =>
      group.name.toLowerCase().includes(search.toLowerCase())
    ) || [];

  const isLoading = groupsLoading || membersLoading;

  const handleUpdate = () => {
    refetchGroups();
    refetchMembers();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Users className="h-8 w-8" />
          <h1 className="text-2xl font-bold font-headline">
            Groups Management
          </h1>
        </div>
        <NewGroupDialog onGroupCreated={handleUpdate}>
           <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Group
          </Button>
        </NewGroupDialog>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search groups..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={view === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setView('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={view === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setView('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {isLoading && (
         <div className="flex justify-center items-center h-64">
           <Loader2 className="h-16 w-16 animate-spin" />
         </div>
      )}

      {!isLoading && view === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => (
            <Card key={group.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl">{group.name}</CardTitle>
                  <Badge variant="secondary">
                    {group.memberIds?.length || 0} members
                  </Badge>
                </div>
                <CardDescription>{group.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Created:{' '}
                  {group.createdAt?.toDate
                    ? group.createdAt.toDate().toLocaleDateString()
                    : 'N/A'}
                </p>
              </CardContent>
              <CardFooter className="gap-2">
                <Button variant="outline" size="sm">
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
                <ManageMembersDialog group={group} members={members || []} onMembersUpdated={handleUpdate}>
                   <Button variant="outline" size="sm">
                      <UserPlus className="mr-2 h-4 w-4" /> Members
                    </Button>
                </ManageMembersDialog>
                <Button variant="outline" size="sm">
                  <Send className="mr-2 h-4 w-4" /> SMS
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
       {!isLoading && filteredGroups.length === 0 && (
         <Card className="flex items-center justify-center h-64">
            <CardContent className="text-center p-6">
                <p className="text-muted-foreground">No groups found.</p>
                {search && <p className="text-sm text-muted-foreground">Try a different search term.</p>}
            </CardContent>
         </Card>
        )}
    </div>
  );
}
