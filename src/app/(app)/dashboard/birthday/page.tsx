'use client';

import { useState, useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader2, Cake, Send, Gift, CalendarClock, CalendarX } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Member = {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  phone?: string;
};

const getNextBirthdayInfo = (dateOfBirth: string) => {
  if (!dateOfBirth) return { daysUntil: Infinity, age: null, date: null, daysSince: Infinity };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const birthDate = new Date(dateOfBirth);
  if (isNaN(birthDate.getTime())) return { daysUntil: Infinity, age: null, date: null, daysSince: Infinity };
  
  const birthMonth = birthDate.getMonth();
  const birthDay = birthDate.getDate();

  let nextBirthday = new Date(today.getFullYear(), birthMonth, birthDay);
  if (nextBirthday < today) {
    nextBirthday.setFullYear(today.getFullYear() + 1);
  }

  const age = today.getFullYear() - birthDate.getFullYear() - (today.getMonth() < birthMonth || (today.getMonth() === birthMonth && today.getDate() < birthDate.getDate()) ? 1 : 0);

  const diffTime = nextBirthday.getTime() - today.getTime();
  const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const birthDateThisYear = new Date(today.getFullYear(), birthMonth, birthDay);
  let daysSince;
  if(today >= birthDateThisYear) {
    daysSince = Math.floor((today.getTime() - birthDateThisYear.getTime()) / (1000 * 60 * 60 * 24));
  } else {
    const pastBirthday = new Date(today.getFullYear() - 1, birthMonth, birthDay);
    daysSince = Math.floor((today.getTime() - pastBirthday.getTime()) / (1000 * 60 * 60 * 24));
  }


  return { daysUntil, age, date: birthDateThisYear, daysSince };
};

function SendSmsDialog({ member }: { member: Member }) {
    const [message, setMessage] = useState(`Happy birthday, ${member.firstName}! We're so glad you're part of our church family. Wishing you a day filled with joy and blessings. From COP Anaji English Assembly.`);

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Send className="mr-2" /> Send Wish
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Send Birthday SMS</DialogTitle>
                    <DialogDescription>
                        Sending a message to {member.firstName} {member.lastName} at {member.phone || 'N/A'}.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea 
                        id="message" 
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={5}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline">Cancel</Button>
                    <Button>Send SMS</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function BirthdayCard({ member, days, type }: { member: Member, days: number, type: 'today' | 'upcoming' | 'past' }) {
    const { age } = getNextBirthdayInfo(member.dateOfBirth || '');
    const birthDate = member.dateOfBirth ? new Date(member.dateOfBirth) : null;
    const getInitials = (firstName?: string, lastName?: string) => {
      return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
    }
    
    let subtitle = '';
    if (type === 'today') {
        subtitle = `Turns ${age} today!`;
    } else if (type === 'upcoming') {
        subtitle = `Turning ${age + 1} in ${days} day(s)`;
    } else if (type === 'past') {
        subtitle = `Turned ${age} ${days} day(s) ago`;
    }

    return (
        <Card className="w-full">
            <CardContent className="p-4 flex items-center gap-4">
                <Avatar className="h-16 w-16">
                    <AvatarImage src={member.profileImageUrl || `https://placehold.co/100x100/222C38/FFFFFF/png?text=${getInitials(member.firstName, member.lastName)}`} />
                    <AvatarFallback>{getInitials(member.firstName, member.lastName)}</AvatarFallback>
                </Avatar>
                <div className="flex-grow">
                    <p className="font-bold text-lg">{member.firstName} {member.lastName}</p>
                    <p className="text-sm text-muted-foreground">{subtitle}</p>
                    <p className="text-xs text-muted-foreground">{birthDate?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</p>
                </div>
                <SendSmsDialog member={member} />
            </CardContent>
        </Card>
    )
}

export default function BirthdayPage() {
  const firestore = useFirestore();
  const membersQuery = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: members, isLoading } = useCollection<Member>(membersQuery);

  const categorizedBirthdays = useMemo(() => {
    if (!members) return { today: [], upcoming: [], past: [] };

    const today: Member[] = [];
    const upcoming: Member[] = [];
    const past: Member[] = [];

    members.forEach(member => {
      if (member.dateOfBirth) {
        const { daysUntil, daysSince } = getNextBirthdayInfo(member.dateOfBirth);
        if (daysUntil === 0) {
          today.push(member);
        } else if (daysUntil > 0 && daysUntil <= 7) {
          upcoming.push({ ...member, daysUntil } as Member & { daysUntil: number });
        } else if (daysSince >= 0 && daysSince <= 7) {
            past.push({ ...member, daysSince } as Member & { daysSince: number });
        }
      }
    });
    
    upcoming.sort((a, b) => (a as any).daysUntil - (b as any).daysUntil);
    past.sort((a, b) => (a as any).daysSince - (b as any).daysSince);

    return { today, upcoming, past };
  }, [members]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-16 w-16 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Cake className="h-8 w-8" />
        <h1 className="text-2xl font-bold font-headline">Birthday Celebrations</h1>
      </div>
      <p className="text-muted-foreground">
        Keep track of upcoming birthdays and send wishes to members of the congregation.
      </p>

      <Tabs defaultValue="today">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="today">
            <Gift className="mr-2"/> Today ({categorizedBirthdays.today.length})
          </TabsTrigger>
          <TabsTrigger value="upcoming">
            <CalendarClock className="mr-2"/> Upcoming ({categorizedBirthdays.upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past">
            <CalendarX className="mr-2"/> Recently Past ({categorizedBirthdays.past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4">
            {categorizedBirthdays.today.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categorizedBirthdays.today.map(member => (
                        <BirthdayCard key={member.id} member={member} days={0} type="today" />
                    ))}
                </div>
            ) : (
                <Card className="flex items-center justify-center h-40">
                    <p className="text-muted-foreground">No birthdays today.</p>
                </Card>
            )}
        </TabsContent>

        <TabsContent value="upcoming" className="mt-4">
            {categorizedBirthdays.upcoming.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categorizedBirthdays.upcoming.map(member => (
                        <BirthdayCard key={member.id} member={member} days={(member as any).daysUntil} type="upcoming" />
                    ))}
                </div>
            ) : (
                 <Card className="flex items-center justify-center h-40">
                    <p className="text-muted-foreground">No upcoming birthdays in the next 7 days.</p>
                </Card>
            )}
        </TabsContent>

        <TabsContent value="past" className="mt-4">
            {categorizedBirthdays.past.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categorizedBirthdays.past.map(member => (
                        <BirthdayCard key={member.id} member={member} days={(member as any).daysSince} type="past" />
                    ))}
                </div>
            ) : (
                 <Card className="flex items-center justify-center h-40">
                    <p className="text-muted-foreground">No birthdays in the last 7 days.</p>
                </Card>
            )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
