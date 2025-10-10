import { Card } from '@/components/shared';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md space-y-6" padding="lg">
        {children}
      </Card>
    </div>
  );
}