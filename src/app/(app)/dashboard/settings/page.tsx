'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, Link as LinkIcon, Eye, EyeOff, Save, Palette, Bell, Moon, Sun, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { useDoc, useFirestore, useMemoFirebase, setDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

type SmsSettingsData = {
  clientId?: string;
  clientSecret?: string;
  senderId?: string;
};

type AppearanceSettingsData = {
    theme?: 'light' | 'dark';
};

type NotificationSettingsData = {
    newMemberEmail?: boolean;
    weeklyBirthdayEmail?: boolean;
    smsFailurePush?: boolean;
};


function AppearanceSettings() {
    const firestore = useFirestore();
    const settingsRef = useMemoFirebase(() => doc(firestore, 'settings', 'appearance'), [firestore]);
    const { data, isLoading } = useDoc<AppearanceSettingsData>(settingsRef);
    const { toast } = useToast();

    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (data?.theme) {
            setTheme(data.theme);
            handleThemeChange(data.theme, false);
        } else {
             handleThemeChange('dark', false);
        }
    }, [data]);
    
    const handleThemeChange = (newTheme: 'light' | 'dark', shouldSet:boolean = true) => {
        if(shouldSet) setTheme(newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }

    const handleSave = () => {
        setIsSaving(true);
        updateDocumentNonBlocking(settingsRef, { theme })
            .then(() => toast({ title: 'Appearance settings saved.' }))
            .catch(() => toast({ variant: 'destructive', title: 'Error saving settings.' }))
            .finally(() => setIsSaving(false));
    };

    if (isLoading) return <Card><CardContent className="p-6"><Loader2 className="animate-spin"/></CardContent></Card>

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-3">
                    <Palette className="h-6 w-6 text-primary"/>
                    <CardTitle>Appearance</CardTitle>
                </div>
                <CardDescription>Customize the look and feel of your application.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label>Theme</Label>
                    <p className="text-sm text-muted-foreground">Select the color scheme for the application.</p>
                    <div className="flex gap-2 pt-2">
                        <Button variant={theme === 'light' ? 'default' : 'outline'} onClick={() => handleThemeChange('light')}>
                            <Sun className="mr-2"/> Light
                        </Button>
                        <Button variant={theme === 'dark' ? 'default' : 'outline'} onClick={() => handleThemeChange('dark')}>
                            <Moon className="mr-2"/> Dark
                        </Button>
                    </div>
                </div>
            </CardContent>
             <CardFooter>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <Loader2 className="animate-spin mr-2"/> : <Save className="mr-2 h-4 w-4" />}
                Save Appearance Settings
              </Button>
            </CardFooter>
        </Card>
    );
}

function NotificationSettings() {
    const firestore = useFirestore();
    const settingsRef = useMemoFirebase(() => doc(firestore, 'settings', 'notifications'), [firestore]);
    const { data, isLoading } = useDoc<NotificationSettingsData>(settingsRef);
    const { toast } = useToast();

    const [settings, setSettings] = useState<NotificationSettingsData>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if(data) {
            setSettings(data);
        }
    }, [data]);

    const handleToggle = (key: keyof NotificationSettingsData) => {
        setSettings(prev => ({...prev, [key]: !prev[key]}));
    }

    const handleSave = () => {
        setIsSaving(true);
        updateDocumentNonBlocking(settingsRef, settings)
            .then(() => toast({ title: 'Notification settings saved.' }))
            .catch(() => toast({ variant: 'destructive', title: 'Error saving settings.' }))
            .finally(() => setIsSaving(false));
    };

    if (isLoading) return <Card><CardContent className="p-6"><Loader2 className="animate-spin"/></CardContent></Card>


    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center gap-3">
                    <Bell className="h-6 w-6 text-primary"/>
                    <CardTitle>Notifications</CardTitle>
                </div>
                <CardDescription>Manage how you receive notifications from the system.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    <h4 className="font-semibold">Email Notifications</h4>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                            <Label htmlFor="new-member-email">New Member Sign-ups</Label>
                            <p className="text-sm text-muted-foreground">Receive an email when a new member joins.</p>
                        </div>
                        <Switch id="new-member-email" checked={!!settings.newMemberEmail} onCheckedChange={() => handleToggle('newMemberEmail')} />
                    </div>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                            <Label htmlFor="birthday-email">Weekly Birthday Digest</Label>
                            <p className="text-sm text-muted-foreground">Get a weekly summary of upcoming birthdays.</p>
                        </div>
                        <Switch id="birthday-email" checked={!!settings.weeklyBirthdayEmail} onCheckedChange={() => handleToggle('weeklyBirthdayEmail')} />
                    </div>
                </div>
                 <div className="space-y-4">
                    <h4 className="font-semibold">Push Notifications</h4>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                            <Label htmlFor="sms-failure-push">SMS Send Failure</Label>
                            <p className="text-sm text-muted-foreground">Get a push notification if a bulk SMS fails.</p>
                        </div>
                        <Switch id="sms-failure-push" checked={!!settings.smsFailurePush} onCheckedChange={() => handleToggle('smsFailurePush')} />
                    </div>
                </div>
            </CardContent>
            <CardFooter>
                <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? <Loader2 className="animate-spin mr-2"/> : <Save className="mr-2 h-4 w-4" />}
                    Save Notification Settings
                </Button>
            </CardFooter>
        </Card>
    );
}

function ApiSettings() {
  const [clientSecretVisible, setClientSecretVisible] = useState(false);
  const firestore = useFirestore();
  const settingsRef = useMemoFirebase(() => doc(firestore, 'settings', 'sms'), [firestore]);
  const { data, isLoading } = useDoc<SmsSettingsData>(settingsRef);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<SmsSettingsData>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (data) {
        setFormData(data);
    }
  }, [data]);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({...prev, [e.target.id]: e.target.value}));
  };

  const handleSave = () => {
    setIsSaving(true);
    setDocumentNonBlocking(settingsRef, formData, { merge: true })
      .then(() => toast({ title: 'API settings saved successfully.' }))
      .catch(() => toast({ variant: 'destructive', title: 'Error saving API settings.' }))
      .finally(() => setIsSaving(false));
  };

  if (isLoading) return <Card><CardContent className="p-6"><Loader2 className="animate-spin"/></CardContent></Card>


  return (
      <Card>
        <CardHeader>
            <div className="flex items-center gap-3">
                <LinkIcon className="h-6 w-6 text-primary"/>
                <CardTitle>Hubtel SMS API Configuration</CardTitle>
            </div>
          <CardDescription>
            Configure your Hubtel SMS API credentials to enable SMS sending
            functionality.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="clientId">Client ID</Label>
            <Input id="clientId" value={formData.clientId || ''} onChange={handleChange}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="clientSecret">Client Secret</Label>
            <div className="relative">
              <Input
                id="clientSecret"
                type={clientSecretVisible ? 'text' : 'password'}
                value={formData.clientSecret || ''} 
                onChange={handleChange}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setClientSecretVisible(!clientSecretVisible)}
              >
                {clientSecretVisible ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span className="sr-only">
                  {clientSecretVisible
                    ? 'Hide secret'
                    : 'Show secret'}
                </span>
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="senderId">Sender ID</Label>
            <Input id="senderId" value={formData.senderId || ''} onChange={handleChange} />
            <p className="text-sm text-muted-foreground">
              This is the name or number that will appear as the sender of
              your SMS messages.
            </p>
          </div>

          <Alert>
            <AlertTitle className="font-bold">API Information</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>
                  Get your API credentials from the Hubtel developer portal
                </li>
                <li>Ensure your account has sufficient SMS credits</li>
                <li>
                  The Sender ID must be approved by Hubtel before use
                </li>
              </ul>
            </AlertDescription>
          </Alert>

        </CardContent>
        <CardFooter>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="animate-spin mr-2"/> : <Save className="mr-2 h-4 w-4" />}
            Save API Configuration
          </Button>
        </CardFooter>
      </Card>
  )
}

export default function SettingsPage() {

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Settings className="h-8 w-8" />
        <h1 className="text-2xl font-bold font-headline">Settings</h1>
      </div>

      <Tabs defaultValue="api">
        <TabsList className="grid w-full grid-cols-3 md:w-[400px]">
          <TabsTrigger value="api">API Configuration</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>
        <TabsContent value="api" className="mt-6">
          <ApiSettings />
        </TabsContent>
        <TabsContent value="appearance" className="mt-6">
            <AppearanceSettings />
        </TabsContent>
        <TabsContent value="notifications" className="mt-6">
             <NotificationSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
