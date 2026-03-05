import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import {
  ArrowRightLeft,
  User,
  Wallet,
  Send,
  Building2,
  ExternalLink,
  CheckCircle,
  MessageSquare,
  Loader2,
  AlertTriangle,
  Phone,
  Settings,
} from "lucide-react";

type TransferStep = "form" | "confirm" | "verify" | "success";

export default function Transfers() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [toMgsBank, setToMgsBank] = useState(false);
  const [step, setStep] = useState<TransferStep>("form");
  const [verificationCode, setVerificationCode] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const { data: balance, isLoading: balanceLoading } = useQuery<{ balance: number }>({
    queryKey: ["/api/account/balance"],
  });

  // Initiate transfer - sends verification code via MGS Messages
  const initiateMutation = useMutation({
    mutationFn: async (data: {
      recipientUsername: string;
      amount: number;
      description?: string;
      toMgsBank: boolean;
    }) => {
      const response = await apiRequest("POST", "/api/transfers/initiate", data);
      const result = await response.json();
      if (!response.ok) {
        const error = new Error(result.message || "Nie udało się zainicjować przelewu") as any;
        error.noPhone = result.noPhone;
        throw error;
      }
      return result;
    },
    onSuccess: (data) => {
      // Admin users skip verification - transfer executed directly
      if (data.skipVerification) {
        toast({
          title: "Przelew wykonany",
          description: data.message || `Przelano ${amount} MGS do ${recipient}`,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/account/balance"] });
        queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
        setStep("success");
        return;
      }
      
      setExpiresAt(data.expiresAt);
      setStep("verify");
      toast({
        title: "Kod wysłany",
        description: "Kod weryfikacyjny został wysłany na MGS Messages",
      });
    },
    onError: (error: any) => {
      if (error.noPhone) {
        toast({
          title: "Brak numeru telefonu",
          description: "Musisz najpierw skonfigurować numer telefonu MGS Messages w ustawieniach",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Błąd",
          description: error.message || "Nie udało się zainicjować przelewu",
          variant: "destructive",
        });
      }
    },
  });

  // Confirm transfer with verification code
  const confirmMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", "/api/transfers/confirm", { code });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Nieprawidłowy kod weryfikacyjny");
      }
      return result;
    },
    onSuccess: () => {
      toast({
        title: "Przelew wykonany",
        description: `Przelano ${amount} MGS do ${recipient}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/account/balance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setStep("success");
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd weryfikacji",
        description: error.message || "Nieprawidłowy kod weryfikacyjny",
        variant: "destructive",
      });
    },
  });

  const formatMGS = (val: number) => {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(amount);

    if (!recipient) {
      toast({
        title: "Błąd",
        description: "Wprowadź nazwę odbiorcy",
        variant: "destructive",
      });
      return;
    }

    if (!amount || amountNum <= 0) {
      toast({
        title: "Błąd",
        description: "Wprowadź poprawną kwotę",
        variant: "destructive",
      });
      return;
    }

    if (balance && amountNum > balance.balance) {
      toast({
        title: "Niewystarczające środki",
        description: "Nie masz wystarczających środków na koncie",
        variant: "destructive",
      });
      return;
    }

    setStep("confirm");
  };

  const handleInitiateTransfer = () => {
    initiateMutation.mutate({
      recipientUsername: recipient,
      amount: parseFloat(amount),
      description: description || undefined,
      toMgsBank,
    });
  };

  const handleVerifyCode = () => {
    if (verificationCode.length !== 6) {
      toast({
        title: "Błąd",
        description: "Kod musi mieć 6 cyfr",
        variant: "destructive",
      });
      return;
    }
    confirmMutation.mutate(verificationCode);
  };

  const resetForm = () => {
    setRecipient("");
    setAmount("");
    setDescription("");
    setToMgsBank(false);
    setStep("form");
    setVerificationCode("");
    setExpiresAt(null);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Przelewy</h1>
        <p className="text-muted-foreground">Przelewaj środki MGS</p>
      </div>

      {/* Balance Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-sm font-medium">Dostępne środki</CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {balanceLoading ? (
            <Skeleton className="h-8 w-32" />
          ) : (
            <div className="text-3xl font-bold font-mono" data-testid="text-available-balance">
              {formatMGS(balance?.balance || 0)} MGS
            </div>
          )}
        </CardContent>
      </Card>

      {/* Phone Number Warning */}
      {!user?.phoneNumber && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Brak numeru telefonu MGS Messages</AlertTitle>
          <AlertDescription>
            Aby wykonać przelew, musisz najpierw skonfigurować numer telefonu MGS Messages w ustawieniach.
            <Link href="/settings">
              <Button variant="ghost" className="p-0 h-auto ml-2 text-destructive-foreground underline" data-testid="link-go-to-settings">
                <Settings className="mr-1 h-3 w-3" />
                Przejdź do ustawień
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Step: Form */}
      {step === "form" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Nowy przelew
            </CardTitle>
            <CardDescription>
              Prześlij MGS do innego użytkownika DBA Bank lub MGS Bank
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-accent/50">
                <div className="flex items-center gap-3">
                  <ExternalLink className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Przelew na MGS Bank</p>
                    <p className="text-sm text-muted-foreground">
                      Prześlij środki na konto w MGS Bank
                    </p>
                  </div>
                </div>
                <Switch
                  checked={toMgsBank}
                  onCheckedChange={setToMgsBank}
                  data-testid="switch-mgs-bank"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipient">
                  {toMgsBank ? "Login MGS Bank" : "Login odbiorcy DBA Bank"}
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="recipient"
                    type="text"
                    placeholder={toMgsBank ? "Login MGS Bank" : "Login użytkownika"}
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="pl-10"
                    data-testid="input-recipient"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Kwota (MGS)</Label>
                <div className="relative">
                  <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10 font-mono text-lg"
                    data-testid="input-amount"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Tytuł przelewu (opcjonalnie)</Label>
                <Textarea
                  id="description"
                  placeholder="Opis przelewu..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="resize-none"
                  rows={2}
                  data-testid="input-description"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={!recipient || !amount || parseFloat(amount) <= 0 || !user?.phoneNumber}
                data-testid="button-continue-transfer"
              >
                <Send className="mr-2 h-4 w-4" />
                Kontynuuj
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step: Confirm */}
      {step === "confirm" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-chart-2" />
              Potwierdź przelew
            </CardTitle>
            <CardDescription>
              Sprawdź dane przed wysłaniem kodu weryfikacyjnego
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 p-4 rounded-lg bg-accent/50">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Od:</span>
                <span className="font-medium">{user?.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Do:</span>
                <span className="font-medium">
                  {recipient}
                  {toMgsBank && (
                    <span className="text-xs text-primary ml-1">(MGS Bank)</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kwota:</span>
                <span className="font-mono font-bold text-lg">
                  {formatMGS(parseFloat(amount))} MGS
                </span>
              </div>
              {description && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tytuł:</span>
                  <span className="font-medium">{description}</span>
                </div>
              )}
            </div>

            <Alert>
              <MessageSquare className="h-4 w-4" />
              <AlertTitle>Weryfikacja przez MGS Messages</AlertTitle>
              <AlertDescription>
                Na numer <strong>{user?.phoneNumber}</strong> zostanie wysłany kod weryfikacyjny przez MGS Messages. Kod jest ważny przez 5 minut.
              </AlertDescription>
            </Alert>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStep("form")}
                data-testid="button-back-to-form"
              >
                Wróć
              </Button>
              <Button
                className="flex-1"
                onClick={handleInitiateTransfer}
                disabled={initiateMutation.isPending}
                data-testid="button-send-code"
              >
                {initiateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Wysyłanie...
                  </>
                ) : (
                  <>
                    <Phone className="mr-2 h-4 w-4" />
                    Wyślij kod
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Verify */}
      {step === "verify" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Wprowadź kod weryfikacyjny
            </CardTitle>
            <CardDescription>
              Kod został wysłany na MGS Messages. Sprawdź wiadomość od "MGS / DBA bank".
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 p-4 rounded-lg bg-accent/50">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Do:</span>
                <span className="font-medium">
                  {recipient}
                  {toMgsBank && (
                    <span className="text-xs text-primary ml-1">(MGS Bank)</span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kwota:</span>
                <span className="font-mono font-bold text-lg">
                  {formatMGS(parseFloat(amount))} MGS
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verification-code">Kod weryfikacyjny (6 cyfr)</Label>
              <Input
                id="verification-code"
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="text-center text-2xl tracking-[0.5em] font-mono"
                maxLength={6}
                data-testid="input-verification-code"
              />
              <p className="text-xs text-muted-foreground text-center">
                Kod jest ważny przez 5 minut
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={resetForm}
                data-testid="button-cancel-transfer"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={handleVerifyCode}
                disabled={confirmMutation.isPending || verificationCode.length !== 6}
                data-testid="button-confirm-transfer"
              >
                {confirmMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Weryfikacja...
                  </>
                ) : (
                  "Zatwierdź przelew"
                )}
              </Button>
            </div>

            <div className="text-center">
              <Button
                variant="ghost"
                size="sm"
                className="text-primary underline"
                onClick={handleInitiateTransfer}
                disabled={initiateMutation.isPending}
                data-testid="button-resend-code"
              >
                {initiateMutation.isPending ? "Wysyłanie..." : "Wyślij kod ponownie"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Success */}
      {step === "success" && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-chart-2/20 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-chart-2" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Przelew wykonany!</h3>
                <p className="text-muted-foreground">
                  Przelano {formatMGS(parseFloat(amount))} MGS do {recipient}
                </p>
              </div>
              <Button onClick={resetForm} className="w-full" data-testid="button-new-transfer">
                Wykonaj kolejny przelew
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info about MGS Messages verification */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="font-medium">Weryfikacja przez MGS Messages</p>
              <p className="text-sm text-muted-foreground">
                Każdy przelew wymaga potwierdzenia kodem wysłanym na MGS Messages.
                Upewnij się, że masz skonfigurowany numer telefonu w ustawieniach.
              </p>
              <a
                href="https://message-MGS.replit.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline inline-flex items-center gap-1 mt-2"
              >
                Otwórz MGS Messages <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info about MGS Bank transfers */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Building2 className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="font-medium">Przelew na MGS Bank</p>
              <p className="text-sm text-muted-foreground">
                Możesz przelewać środki na swoje konto w MGS Bank. Włącz przełącznik
                "Przelew na MGS Bank" i podaj swój login z MGS Bank jako odbiorcę.
              </p>
              <a
                href="https://bank-mgs.replit.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline inline-flex items-center gap-1 mt-2"
              >
                Otwórz MGS Bank <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
