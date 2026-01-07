import { Church } from 'lucide-react';

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="bg-primary p-2 rounded-lg">
        <Church className="h-6 w-6 text-primary-foreground" />
      </div>
      <div>
        <h1 className="text-lg font-bold text-foreground">COP SMS</h1>
        <p className="text-xs text-muted-foreground">Anaji English Assembly</p>
      </div>
    </div>
  );
}
