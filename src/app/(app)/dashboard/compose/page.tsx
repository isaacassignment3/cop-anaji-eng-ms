'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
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
  useUser,
  addDocumentNonBlocking,
} from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { ChevronDown, Loader2, Send, Users, Contact, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

type Group = {
  id: string;
  name: string;
  memberIds?: string[];
};

type Member = {
  id: string;
  firstName: string;
  lastName:string;
  phone?: string;
  groupIds?: string[];
};

type SmsTemplate = {
  id: string;
  title: string;
  content: string;
};

export default function ComposeSmsPage() {
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const groupsQuery = useMemoFirebase(() => collection(firestore, 'groups'), [firestore]);
  const { data: groups, isLoading: groupsLoading } = useCollection<Group>(groupsQuery);

  const membersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: members, isLoading: membersLoading } = useCollection<Member>(membersQuery);

  const templatesQuery = useMemoFirebase(() => collection(firestore, 'smsTemplates'), [firestore]);
  const { data: templates, isLoading: templatesLoading } = useCollection<SmsTemplate>(templatesQuery);

  const recipients = useMemo(() => {
    if (!members || selectedGroupIds.length === 0) return [];
    
    const recipientSet = new Set<Member>();
    const selectedGroupSet = new Set(selectedGroupIds);

    members.forEach(member => {
        // If 'all' is selected, add everyone
        if (selectedGroupSet.has('all')) {
            if(member.phone) recipientSet.add(member);
            return;
        }
        
        // Otherwise check for intersection of groups
        if (member.groupIds?.some(gid => selectedGroupSet.has(gid))) {
            if(member.phone) recipientSet.add(member);
        }
    });

    return Array.from(recipientSet);
  }, [members, selectedGroupIds]);
  
  const handleTemplateChange = (templateId: string) => {
    const selectedTemplate = templates?.find(t => t.id === templateId);
    if (selectedTemplate) {
        setMessage(selectedTemplate.content);
    }
  };

  const handleSendSms = async () => {
    if (!message || recipients.length === 0 || !user) {
        toast({ variant: 'destructive', title: 'Missing Information', description: 'Please select recipients and enter a message.' });
        return;
    };
    setIsSubmitting(true);
    
    try {
        const historyCol = collection(firestore, 'smsHistory');
        const groupNames = selectedGroupIds.map(id => {
            if (id === 'all') return 'All Members';
            return groups?.find(g => g.id === id)?.name || '';
        }).filter(Boolean);
        
        await addDocumentNonBlocking(historyCol, {
            content: message,
            sentAt: serverTimestamp(),
            senderId: user.uid,
            recipientCount: recipients.length,
            groupNames: groupNames,
            status: 'sent', // This is a mock status
        });
        
        toast({ title: 'SMS Sent!', description: `Your message has been sent to ${recipients.length} recipients.`});
        setMessage('');
        setSelectedGroupIds([]);

    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to send SMS.'});
        console.error(error);
    } finally {
        setIsSubmitting(false);
    }

  }

  const isLoading = groupsLoading || membersLoading || templatesLoading;
  
  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Send className="h-8 w-8" />
        <h1 className="text-2xl font-bold font-headline">Compose SMS</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>Message Details</CardTitle>
            <CardDescription>Select recipients and write your message.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Select Groups</Label>
               <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start font-normal">
                    <span className="truncate">
                      {selectedGroupIds.length > 0
                       ? groups?.filter(g => selectedGroupIds.includes(g.id) || selectedGroupIds.includes('all')).map(g => g.name).join(', ') || 'All Members'
                       : "Select groups to send message to"}
                    </span>
                    <ChevronDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                   <div className="p-2 space-y-1">
                    <Label className="flex items-center gap-2 font-normal p-2 rounded-md hover:bg-accent">
                        <Checkbox
                            checked={selectedGroupIds.includes('all')}
                            onCheckedChange={(checked) => {
                                setSelectedGroupIds(checked ? ['all'] : [])
                            }}
                        />
                        All Members
                    </Label>
                    {groups?.map(group => (
                        <Label key={group.id} className="flex items-center gap-2 font-normal p-2 rounded-md hover:bg-accent">
                             <Checkbox 
                                checked={selectedGroupIds.includes(group.id)}
                                onCheckedChange={(checked) => {
                                    setSelectedGroupIds(prev => 
                                        checked 
                                        ? [...prev.filter(id => id !== 'all'), group.id]
                                        : prev.filter(id => id !== group.id)
                                    )
                                }}
                                disabled={selectedGroupIds.includes('all')}
                             />
                            {group.name}
                        </Label>
                    ))}
                   </div>
                </PopoverContent>
              </Popover>
            </div>
             <div className="space-y-2">
              <Label htmlFor="template">Use a Template (Optional)</Label>
              <Select onValueChange={handleTemplateChange} disabled={templates?.length === 0}>
                <SelectTrigger id="template">
                  <SelectValue placeholder={templatesLoading ? 'Loading templates...' : 'Select a template...'} />
                </SelectTrigger>
                <SelectContent>
                  {templates?.map(template => (
                    <SelectItem key={template.id} value={template.id}>{template.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea 
                id="message" 
                rows={8} 
                placeholder="Type your message here. You can use {firstName} and {lastName} as placeholders."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <p className="text-xs text-muted-foreground text-right">{message.length} characters</p>
            </div>
            <Button onClick={handleSendSms} disabled={isSubmitting || isLoading}>
                {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : <Send className="mr-2"/>}
                Send Message
            </Button>
          </CardContent>
        </Card>
        
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Recipients</CardTitle>
            <CardDescription>A preview of who will receive this message.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-lg font-bold mb-4">
                <div className="flex items-center gap-2"><Users/> Total</div>
                <span>{recipients.length}</span>
            </div>
            {recipients.length > 0 ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                    {recipients.map(r => (
                        <div key={r.id} className="flex items-center justify-between text-sm p-2 rounded-md bg-secondary">
                            <span>{r.firstName} {r.lastName}</span>
                            <span className="text-muted-foreground">{r.phone}</span>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center text-muted-foreground py-10">
                    <Contact className="mx-auto h-8 w-8 mb-2"/>
                    <p>No recipients selected.</p>
                </div>
            )}
             <Alert className="mt-4">
                <Info className="h-4 w-4" />
                <AlertTitle>Note</AlertTitle>
                <AlertDescription>
                   Only members with a valid phone number will be included in the recipient list.
                </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

    