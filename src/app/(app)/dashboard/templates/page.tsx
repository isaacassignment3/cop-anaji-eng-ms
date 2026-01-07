'use client';

import { useState } from 'react';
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
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  MoreVertical,
} from 'lucide-react';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
} from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';

type SmsTemplate = {
  id: string;
  title: string;
  content: string;
};

function TemplateFormDialog({
  template,
  onSaved,
}: {
  template?: SmsTemplate | null;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [title, setTitle] = useState(template?.title || '');
  const [content, setContent] = useState(template?.content || '');
  const firestore = useFirestore();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    setIsSubmitting(true);

    try {
      if (template) {
        const templateRef = doc(firestore, 'smsTemplates', template.id);
        await updateDocumentNonBlocking(templateRef, { title, content });
        toast({ title: 'Template updated successfully' });
      } else {
        const templatesCol = collection(firestore, 'smsTemplates');
        await addDocumentNonBlocking(templatesCol, {
          title,
          content,
          createdAt: serverTimestamp(),
        });
        toast({ title: 'Template created successfully' });
      }
      onSaved();
      setOpen(false);
      setTitle('');
      setContent('');
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error saving template' });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
        setTitle(template?.title || '');
        setContent(template?.content || '');
    }
    setOpen(isOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {template ? (
          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <Pencil className="mr-2 h-4 w-4" /> Edit
          </DropdownMenuItem>
        ) : (
          <Button>
            <Plus className="mr-2 h-4 w-4" /> New Template
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{template ? 'Edit' : 'Create'} SMS Template</DialogTitle>
            <DialogDescription>
              {template ? 'Update the details for your template.' : 'Create a new reusable SMS template.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Template Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Message Content</Label>
              <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} rows={5} required />
              <p className="text-xs text-muted-foreground">You can use {`{firstName}`} and {`{lastName}`} as placeholders.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin mr-2" />}
              Save Template
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteTemplateDialog({ templateId, onDeleted }: { templateId: string; onDeleted: () => void; }) {
    const [open, setOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const firestore = useFirestore();
    const { toast } = useToast();

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            await deleteDocumentNonBlocking(doc(firestore, 'smsTemplates', templateId));
            toast({ title: 'Template deleted' });
            onDeleted();
            setOpen(false);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error deleting template' });
        } finally {
            setIsDeleting(false);
        }
    };

    return (
         <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                <DialogTitle>Are you sure?</DialogTitle>
                <DialogDescription>
                    This action cannot be undone. This will permanently delete the template.
                </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="animate-spin" /> : 'Delete'}
                </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function TemplatesPage() {
  const firestore = useFirestore();
  const templatesQuery = useMemoFirebase(() => collection(firestore, 'smsTemplates'), [firestore]);
  const { data: templates, isLoading, refetch } = useCollection<SmsTemplate>(templatesQuery);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <FileText className="h-8 w-8" />
          <h1 className="text-2xl font-bold font-headline">SMS Templates</h1>
        </div>
        <TemplateFormDialog onSaved={refetch} />
      </div>
      <p className="text-muted-foreground">
        Create and manage reusable templates for your bulk SMS messages.
      </p>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-16 w-16 animate-spin" />
        </div>
      ) : templates && templates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card key={template.id} className="flex flex-col">
              <CardHeader>
                <CardTitle className="flex justify-between items-start">
                  <span>{template.title}</span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 -mt-2">
                            <MoreVertical className="h-4 w-4"/>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <TemplateFormDialog template={template} onSaved={refetch} />
                        <DeleteTemplateDialog templateId={template.id} onDeleted={refetch} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-sm text-muted-foreground line-clamp-4">{template.content}</p>
              </CardContent>
              <CardFooter>
                  <Button asChild variant="secondary" className="w-full">
                    <Link href="/dashboard/compose">Use Template</Link>
                  </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="flex items-center justify-center h-64">
          <CardContent className="text-center p-6">
            <h3 className="text-lg font-semibold">No Templates Yet</h3>
            <p className="text-muted-foreground mt-2">
              Get started by creating your first SMS template.
            </p>
            <div className="mt-4">
              <TemplateFormDialog onSaved={refetch} />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
