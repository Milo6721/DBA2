import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Building2, Lock, User, ArrowRight, CheckCircle, Shield, Wallet } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Register() {
  const [, setLocation] = useLocation();
  const { register } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [mgsPaymentComplete, setMgsPaymentComplete] = useState(false);

  // Step 1: MGS Bank payment
  const [mgsUsername, setMgsUsername] = useState("");
  const [mgsPassword, setMgsPassword] = useState("");

  // Step 2: DBA account creation
  const [dbaUsername, setDbaUsername] = useState("");
  const [dbaPassword, setDbaPassword] = useState("");
  const [dbaPasswordConfirm, setDbaPasswordConfirm] = useState("");

  const handleMgsPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mgsUsername || !mgsPassword) {
      toast({
        title: "Błąd",
        description: "Wprowadź dane logowania MGS Bank",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    // Simulate MGS Bank payment verification
    try {
      const response = await fetch("/api/mgs/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mgsUsername, mgsPassword }),
      });
      const data = await response.json();

      if (data.success) {
        setMgsPaymentComplete(true);
        setStep(2);
        toast({
          title: "Płatność zakończona",
          description: "1 MGS zostało pobrane. Przejdź do rejestracji konta DBA.",
        });
      } else {
        toast({
          title: "Błąd płatności",
          description: data.message || "Nie udało się przetworzyć płatności",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Błąd",
        description: "Nie można połączyć z MGS Bank",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const handleDbaRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dbaUsername || !dbaPassword) {
      toast({
        title: "Błąd",
        description: "Wprowadź login i hasło",
        variant: "destructive",
      });
      return;
    }

    if (dbaPassword !== dbaPasswordConfirm) {
      toast({
        title: "Błąd",
        description: "Hasła nie są takie same",
        variant: "destructive",
      });
      return;
    }

    if (dbaPassword.length < 4) {
      toast({
        title: "Błąd",
        description: "Hasło musi mieć co najmniej 4 znaki",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const success = await register(dbaUsername, dbaPassword, mgsUsername);
    setIsLoading(false);

    if (success) {
      toast({
        title: "Konto utworzone",
        description: "Witamy w DBA Business Bank!",
      });
      setLocation("/dashboard");
    } else {
      toast({
        title: "Błąd rejestracji",
        description: "Nie udało się utworzyć konta. Login może być już zajęty.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Building2 className="h-8 w-8 text-primary" />
          <span className="font-bold text-xl">DBA Bank</span>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <Building2 className="h-8 w-8 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold">Rejestracja</CardTitle>
              <CardDescription>Utwórz konto w DBA Business Bank</CardDescription>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className={step === 1 ? "text-primary font-medium" : "text-muted-foreground"}>
                  Krok 1: Płatność MGS
                </span>
                <span className={step === 2 ? "text-primary font-medium" : "text-muted-foreground"}>
                  Krok 2: Konto DBA
                </span>
              </div>
              <Progress value={step === 1 ? 50 : 100} className="h-2" />
            </div>
          </CardHeader>

          <CardContent>
            {step === 1 && (
              <form onSubmit={handleMgsPayment} className="space-y-4">
                <div className="bg-accent/50 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Wallet className="h-5 w-5 text-primary" />
                    <span className="font-semibold">Opłata rejestracyjna</span>
                  </div>
                  <p className="text-2xl font-mono font-bold text-primary">1 MGS</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Zaloguj się do MGS Bank aby opłacić rejestrację
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mgs-username">Login MGS Bank</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="mgs-username"
                      type="text"
                      placeholder="Login MGS"
                      value={mgsUsername}
                      onChange={(e) => setMgsUsername(e.target.value)}
                      className="pl-10"
                      data-testid="input-mgs-username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mgs-password">Hasło MGS Bank</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="mgs-password"
                      type="password"
                      placeholder="Hasło MGS"
                      value={mgsPassword}
                      onChange={(e) => setMgsPassword(e.target.value)}
                      className="pl-10"
                      data-testid="input-mgs-password"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  data-testid="button-mgs-pay"
                >
                  {isLoading ? (
                    "Przetwarzanie..."
                  ) : (
                    <>
                      Zapłać 1 MGS <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Twoje dane MGS Bank są bezpieczne i nie są przechowywane
                </p>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleDbaRegistration} className="space-y-4">
                <div className="bg-chart-2/10 rounded-lg p-4 mb-4 flex items-center gap-3">
                  <CheckCircle className="h-6 w-6 text-chart-2" />
                  <div>
                    <p className="font-semibold text-chart-2">Płatność zweryfikowana</p>
                    <p className="text-sm text-muted-foreground">1 MGS zostało pobrane</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dba-username">Login DBA Bank</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="dba-username"
                      type="text"
                      placeholder="Wybierz login"
                      value={dbaUsername}
                      onChange={(e) => setDbaUsername(e.target.value)}
                      className="pl-10"
                      data-testid="input-dba-username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dba-password">Hasło DBA Bank</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="dba-password"
                      type="password"
                      placeholder="Wybierz hasło"
                      value={dbaPassword}
                      onChange={(e) => setDbaPassword(e.target.value)}
                      className="pl-10"
                      data-testid="input-dba-password"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dba-password-confirm">Potwierdź hasło</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="dba-password-confirm"
                      type="password"
                      placeholder="Powtórz hasło"
                      value={dbaPasswordConfirm}
                      onChange={(e) => setDbaPasswordConfirm(e.target.value)}
                      className="pl-10"
                      data-testid="input-dba-password-confirm"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  data-testid="button-create-account"
                >
                  {isLoading ? "Tworzenie konta..." : "Utwórz konto DBA"}
                </Button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Button
                variant="ghost"
                onClick={() => setLocation("/")}
                data-testid="button-back-to-login"
              >
                Powrót do logowania
              </Button>
            </div>

            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Shield className="h-3 w-3" />
                <span>Bezpieczne połączenie SSL</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <footer className="p-4 text-center text-sm text-muted-foreground border-t">
        <p>DBA Business & Development Bank - Waluta MGS</p>
      </footer>
    </div>
  );
}
