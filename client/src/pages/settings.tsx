import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  User,
  Lock,
  Bell,
  Shield,
  ExternalLink,
  Moon,
  Sun,
  Link2,
  Unlink,
  CheckCircle,
  AlertCircle,
  QrCode,
  Smartphone,
  Copy,
  Loader2,
  Image,
  MessageSquare,
  Phone,
} from "lucide-react";

import dogImage from "@assets/2fa-dog.png";
import chatbotImage from "@assets/2fa-mgs-chatbot.png";
import roseImage from "@assets/2fa-rose.png";
import chocolateImage from "@assets/2fa-chocolate.png";

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [darkMode, setDarkMode] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [mgsUsername, setMgsUsername] = useState("");
  
  // 2FA state
  const [twoFactorDialogOpen, setTwoFactorDialogOpen] = useState(false);
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  const [twoFactorQrCode, setTwoFactorQrCode] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [picturePasswordDialogOpen, setPicturePasswordDialogOpen] = useState(false);
  
  // Password change state
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Phone number state
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("dba_theme");
    setDarkMode(stored === "dark");
  }, []);

  const handleDarkModeChange = (enabled: boolean) => {
    setDarkMode(enabled);
    localStorage.setItem("dba_theme", enabled ? "dark" : "light");
    document.documentElement.classList.toggle("dark", enabled);
    toast({
      title: enabled ? "Tryb ciemny włączony" : "Tryb jasny włączony",
      description: "Zmiana zapisana",
    });
  };

  // Notifications mutation - saves to database
  const notificationsMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const response = await apiRequest("POST", "/api/settings/notifications", { enabled });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      toast({
        title: "Zapisano",
        description: "Ustawienia powiadomień zostały zaktualizowane",
      });
    },
    onError: () => {
      toast({
        title: "Błąd",
        description: "Nie udało się zapisać ustawień",
        variant: "destructive",
      });
    },
  });

  // 2FA setup mutation - generates QR code
  const setup2FAMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/2fa/setup", {});
      return response.json();
    },
    onSuccess: (data) => {
      setTwoFactorSecret(data.secret);
      setTwoFactorQrCode(data.qrCodeDataUrl);
      setTwoFactorDialogOpen(true);
    },
    onError: () => {
      toast({
        title: "Błąd",
        description: "Nie udało się wygenerować kodu 2FA",
        variant: "destructive",
      });
    },
  });

  // 2FA enable mutation - verifies and saves
  const enable2FAMutation = useMutation({
    mutationFn: async ({ secret, code }: { secret: string; code: string }) => {
      const response = await apiRequest("POST", "/api/auth/2fa/enable", { secret, code });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      setTwoFactorDialogOpen(false);
      setVerificationCode("");
      setTwoFactorSecret("");
      setTwoFactorQrCode("");
      toast({
        title: "2FA włączone",
        description: "Uwierzytelnianie dwuskładnikowe zostało aktywowane",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd weryfikacji",
        description: error.message || "Nieprawidłowy kod. Spróbuj ponownie.",
        variant: "destructive",
      });
    },
  });

  // 2FA disable mutation
  const disable2FAMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/2fa/disable", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      toast({
        title: "2FA wyłączone",
        description: "Uwierzytelnianie dwuskładnikowe zostało wyłączone",
      });
    },
    onError: () => {
      toast({
        title: "Błąd",
        description: "Nie udało się wyłączyć 2FA",
        variant: "destructive",
      });
    },
  });

  // Picture password 2FA enable mutation
  const enablePicture2FAMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/2fa/picture/enable", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      setPicturePasswordDialogOpen(false);
      toast({
        title: "Hasło obrazkowe włączone",
        description: "Uwierzytelnianie obrazkowe zostało aktywowane",
      });
    },
    onError: () => {
      toast({
        title: "Błąd",
        description: "Nie udało się włączyć hasła obrazkowego",
        variant: "destructive",
      });
    },
  });

  const linkMgsMutation = useMutation({
    mutationFn: async (mgsUsername: string) => {
      const response = await apiRequest("POST", "/api/account/link-mgs", { mgsUsername });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Konto powiązane",
        description: "Twoje konto MGS Bank zostało powiązane",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      setLinkDialogOpen(false);
      setMgsUsername("");
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się powiązać konta",
        variant: "destructive",
      });
    },
  });

  const unlinkMgsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/account/unlink-mgs", {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Konto odłączone",
        description: "Powiązanie z MGS Bank zostało usunięte",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się odłączyć konta",
        variant: "destructive",
      });
    },
  });

  const handleLinkMgs = () => {
    if (!mgsUsername.trim()) {
      toast({
        title: "Błąd",
        description: "Wprowadź nazwę użytkownika MGS Bank",
        variant: "destructive",
      });
      return;
    }
    linkMgsMutation.mutate(mgsUsername.trim());
  };

  // Phone number mutation
  const updatePhoneMutation = useMutation({
    mutationFn: async (phone: string) => {
      const response = await apiRequest("POST", "/api/settings/phone", { phoneNumber: phone });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Nie udało się zapisać numeru telefonu");
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      setPhoneDialogOpen(false);
      setPhoneNumber("");
      toast({
        title: "Zapisano",
        description: "Numer telefonu MGS Messages został zaktualizowany",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się zapisać numeru telefonu",
        variant: "destructive",
      });
    },
  });

  const removePhoneMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/settings/phone", { phoneNumber: null });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Nie udało się usunąć numeru telefonu");
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      toast({
        title: "Usunięto",
        description: "Numer telefonu MGS Messages został usunięty",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się usunąć numeru telefonu",
        variant: "destructive",
      });
    },
  });

  const handleSavePhone = () => {
    if (!phoneNumber.trim()) {
      toast({
        title: "Błąd",
        description: "Wprowadź numer telefonu",
        variant: "destructive",
      });
      return;
    }
    updatePhoneMutation.mutate(phoneNumber.trim());
  };

  const handle2FAToggle = () => {
    if (user?.twoFactorEnabled) {
      disable2FAMutation.mutate();
    } else {
      setup2FAMutation.mutate();
    }
  };

  const handleVerify2FA = () => {
    if (verificationCode.length !== 6) {
      toast({
        title: "Błąd",
        description: "Kod musi mieć 6 cyfr",
        variant: "destructive",
      });
      return;
    }
    enable2FAMutation.mutate({ secret: twoFactorSecret, code: verificationCode });
  };

  const copySecret = () => {
    navigator.clipboard.writeText(twoFactorSecret);
    toast({
      title: "Skopiowano",
      description: "Klucz sekretny został skopiowany",
    });
  };

  // Password change mutation
  const changePasswordMutation = useMutation({
    mutationFn: async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => {
      const response = await apiRequest("POST", "/api/auth/change-password", { currentPassword, newPassword });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Hasło zmienione",
        description: "Twoje hasło zostało pomyślnie zmienione",
      });
      setPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się zmienić hasła",
        variant: "destructive",
      });
    },
  });

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Błąd",
        description: "Wypełnij wszystkie pola",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "Błąd",
        description: "Nowe hasła nie są identyczne",
        variant: "destructive",
      });
      return;
    }
    if (newPassword.length < 4) {
      toast({
        title: "Błąd",
        description: "Nowe hasło musi mieć minimum 4 znaki",
        variant: "destructive",
      });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Ustawienia</h1>
        <p className="text-muted-foreground">Zarządzaj swoim kontem</p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Profil
          </CardTitle>
          <CardDescription>Informacje o koncie</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Nazwa użytkownika</Label>
            <Input
              id="username"
              value={user?.username || ""}
              disabled
              className="bg-muted"
              data-testid="input-username"
            />
          </div>
        </CardContent>
      </Card>

      {/* MGS Bank Integration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Integracja z MGS Bank
          </CardTitle>
          <CardDescription>
            Powiąż swoje konto z MGS Bank aby przelewać środki między bankami
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-accent/50">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {user?.mgsUsername ? (
                  <CheckCircle className="h-5 w-5 text-chart-2" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">
                    {user?.mgsUsername ? "Konto powiązane" : "Brak powiązania"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {user?.mgsUsername
                      ? `Login MGS Bank: ${user.mgsUsername}`
                      : "Powiąż konto aby korzystać z przelewów"}
                  </p>
                </div>
              </div>
              {user?.mgsUsername ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => unlinkMgsMutation.mutate()}
                  disabled={unlinkMgsMutation.isPending}
                  data-testid="button-unlink-mgs"
                >
                  <Unlink className="mr-2 h-4 w-4" />
                  Odłącz
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setLinkDialogOpen(true)}
                  data-testid="button-link-mgs"
                >
                  <Link2 className="mr-2 h-4 w-4" />
                  Powiąż
                </Button>
              )}
            </div>
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Jak to działa:</strong>
            </p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Powiąż swój login z MGS Bank</li>
              <li>Przy przelewach do MGS Bank, podaj login odbiorcy</li>
              <li>Środki zostaną przelane na konto w MGS Bank</li>
            </ol>
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a
                href="https://bank-mgs.replit.app/"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-open-mgs-bank"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Otwórz MGS Bank
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* MGS Messages Integration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            MGS Messages - Weryfikacja przelewów
          </CardTitle>
          <CardDescription>
            Podaj swój numer telefonu z MGS Messages, aby otrzymywać kody weryfikacyjne przy przelewach
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-accent/50">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {user?.phoneNumber ? (
                  <CheckCircle className="h-5 w-5 text-chart-2" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <p className="font-medium">
                    {user?.phoneNumber ? "Numer powiązany" : "Brak numeru telefonu"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {user?.phoneNumber
                      ? `Numer: ${user.phoneNumber}`
                      : "Dodaj numer aby zabezpieczyć przelewy"}
                  </p>
                </div>
              </div>
              {user?.phoneNumber ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removePhoneMutation.mutate()}
                  disabled={removePhoneMutation.isPending}
                  data-testid="button-remove-phone"
                >
                  <Unlink className="mr-2 h-4 w-4" />
                  Usuń
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setPhoneDialogOpen(true)}
                  data-testid="button-add-phone"
                >
                  <Phone className="mr-2 h-4 w-4" />
                  Dodaj numer
                </Button>
              )}
            </div>
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Jak to działa:</strong>
            </p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Dodaj numer telefonu z aplikacji MGS Messages</li>
              <li>Przy każdym przelewie otrzymasz kod weryfikacyjny</li>
              <li>Wprowadź kod w banku, aby potwierdzić transakcję</li>
            </ol>
          </div>

          <Separator />

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a
                href="https://message-MGS.replit.app/"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="link-open-mgs-messages"
              >
                <ExternalLink className="mr-2 h-4 w-4" />
                Otwórz MGS Messages
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            Wygląd
          </CardTitle>
          <CardDescription>Dostosuj wygląd aplikacji</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Tryb ciemny</Label>
              <p className="text-sm text-muted-foreground">
                Włącz ciemny motyw aplikacji
              </p>
            </div>
            <Switch
              checked={darkMode}
              onCheckedChange={handleDarkModeChange}
              data-testid="switch-dark-mode"
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Powiadomienia
          </CardTitle>
          <CardDescription>Zarządzaj powiadomieniami (zapisywane w bazie danych)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Powiadomienia o transakcjach</Label>
              <p className="text-sm text-muted-foreground">
                Otrzymuj powiadomienia o nowych transakcjach
              </p>
            </div>
            <Switch
              checked={user?.notificationsEnabled ?? true}
              onCheckedChange={(enabled) => notificationsMutation.mutate(enabled)}
              disabled={notificationsMutation.isPending}
              data-testid="switch-notifications"
            />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Bezpieczeństwo
          </CardTitle>
          <CardDescription>Ustawienia zabezpieczeń konta (zapisywane w bazie danych)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 2FA Status */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Label>Uwierzytelnianie dwuskładnikowe (2FA)</Label>
              {user?.twoFactorEnabled && (
                <span className="text-xs bg-chart-2/20 text-chart-2 px-2 py-0.5 rounded-md font-medium">
                  {(user as any)?.twoFactorType === "picture" ? "Hasło obrazkowe" : "Aplikacja"}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Dodatkowa warstwa zabezpieczeń - wymagana weryfikacja przy logowaniu
            </p>

            {/* 2FA Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* TOTP Option */}
              <div className={`p-4 rounded-lg border-2 ${user?.twoFactorEnabled && (user as any)?.twoFactorType !== "picture" ? "border-chart-2 bg-chart-2/10" : "border-border"}`}>
                <div className="flex items-start gap-3">
                  <Smartphone className="h-6 w-6 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">Aplikacja Authenticator</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Kod 6-cyfrowy z aplikacji (Google Authenticator, Authy)
                    </p>
                    <Button
                      size="sm"
                      variant={user?.twoFactorEnabled && (user as any)?.twoFactorType !== "picture" ? "destructive" : "default"}
                      className="mt-3"
                      onClick={handle2FAToggle}
                      disabled={setup2FAMutation.isPending || disable2FAMutation.isPending}
                      data-testid="button-totp-2fa"
                    >
                      {user?.twoFactorEnabled && (user as any)?.twoFactorType !== "picture" ? "Wyłącz" : "Włącz"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Picture Password Option */}
              <div className={`p-4 rounded-lg border-2 ${user?.twoFactorEnabled && (user as any)?.twoFactorType === "picture" ? "border-chart-2 bg-chart-2/10" : "border-border"}`}>
                <div className="flex items-start gap-3">
                  <Image className="h-6 w-6 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="font-medium">Hasło obrazkowe</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Kliknij 4 obrazki w odpowiedniej kolejności
                    </p>
                    <Button
                      size="sm"
                      variant={user?.twoFactorEnabled && (user as any)?.twoFactorType === "picture" ? "destructive" : "default"}
                      className="mt-3"
                      onClick={() => {
                        if (user?.twoFactorEnabled && (user as any)?.twoFactorType === "picture") {
                          disable2FAMutation.mutate();
                        } else {
                          setPicturePasswordDialogOpen(true);
                        }
                      }}
                      disabled={disable2FAMutation.isPending || enablePicture2FAMutation.isPending}
                      data-testid="button-picture-2fa"
                    >
                      {user?.twoFactorEnabled && (user as any)?.twoFactorType === "picture" ? "Wyłącz" : "Włącz"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Zmiana hasła</Label>
            <p className="text-sm text-muted-foreground mb-3">
              Regularna zmiana hasła zwiększa bezpieczeństwo konta
            </p>
            <Button 
              variant="outline" 
              onClick={() => setPasswordDialogOpen(true)}
              data-testid="button-change-password"
            >
              <Lock className="mr-2 h-4 w-4" />
              Zmień hasło
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Account Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" />
            <span>DBA Business Bank - Bezpieczne połączenie SSL</span>
          </div>
        </CardContent>
      </Card>

      {/* Link MGS Dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Powiąż konto MGS Bank</DialogTitle>
            <DialogDescription>
              Wprowadź swój login z MGS Bank, aby móc przelewać środki między bankami
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mgs-username">Login MGS Bank</Label>
              <Input
                id="mgs-username"
                placeholder="Twój login z MGS Bank"
                value={mgsUsername}
                onChange={(e) => setMgsUsername(e.target.value)}
                data-testid="input-mgs-username"
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setLinkDialogOpen(false)}
                data-testid="button-cancel-link"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={handleLinkMgs}
                disabled={linkMgsMutation.isPending || !mgsUsername.trim()}
                data-testid="button-confirm-link"
              >
                {linkMgsMutation.isPending ? "Zapisywanie..." : "Powiąż konto"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 2FA Setup Dialog */}
      <Dialog open={twoFactorDialogOpen} onOpenChange={setTwoFactorDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5" />
              Konfiguracja 2FA
            </DialogTitle>
            <DialogDescription>
              Zeskanuj kod QR aplikacją uwierzytelniającą, a następnie wprowadź wygenerowany kod
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* QR Code */}
            <div className="flex justify-center">
              {twoFactorQrCode ? (
                <div className="p-4 bg-white rounded-lg">
                  <img 
                    src={twoFactorQrCode} 
                    alt="QR Code for 2FA" 
                    className="w-48 h-48"
                    data-testid="img-2fa-qrcode"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 flex items-center justify-center bg-muted rounded-lg">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              )}
            </div>

            {/* Manual entry */}
            <div className="space-y-2">
              <Label>Lub wprowadź klucz ręcznie:</Label>
              <div className="flex gap-2">
                <Input 
                  value={twoFactorSecret} 
                  readOnly 
                  className="font-mono text-sm bg-muted"
                  data-testid="input-2fa-secret"
                />
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={copySecret}
                  data-testid="button-copy-secret"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Verification code input */}
            <div className="space-y-2">
              <Label htmlFor="verification-code">Kod weryfikacyjny (6 cyfr)</Label>
              <Input
                id="verification-code"
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center text-2xl tracking-[0.5em] font-mono"
                maxLength={6}
                data-testid="input-2fa-code"
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setTwoFactorDialogOpen(false);
                  setVerificationCode("");
                }}
                data-testid="button-cancel-2fa"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={handleVerify2FA}
                disabled={enable2FAMutation.isPending || verificationCode.length !== 6}
                data-testid="button-confirm-2fa"
              >
                {enable2FAMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Weryfikacja...
                  </>
                ) : (
                  "Aktywuj 2FA"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Picture Password Setup Dialog */}
      <Dialog open={picturePasswordDialogOpen} onOpenChange={setPicturePasswordDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Image className="h-5 w-5" />
              Konfiguracja hasła obrazkowego
            </DialogTitle>
            <DialogDescription>
              Zapamiętaj kolejność klikania obrazków - będziesz musiał je kliknąć w tej samej kolejności przy logowaniu
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="p-4 rounded-lg bg-accent/30">
              <p className="font-medium text-center mb-4">Kolejność klikania:</p>
              <div className="grid grid-cols-4 gap-3">
                <div className="text-center">
                  <div className="relative">
                    <img 
                      src={dogImage} 
                      alt="Piesek" 
                      className="w-full aspect-square object-cover rounded-lg border-2 border-chart-2"
                    />
                    <span className="absolute -top-2 -left-2 bg-chart-2 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Piesek</p>
                </div>
                <div className="text-center">
                  <div className="relative">
                    <img 
                      src={chatbotImage} 
                      alt="MGS Chatbot" 
                      className="w-full aspect-square object-cover rounded-lg border-2 border-chart-2"
                    />
                    <span className="absolute -top-2 -left-2 bg-chart-2 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Chatbot</p>
                </div>
                <div className="text-center">
                  <div className="relative">
                    <img 
                      src={roseImage} 
                      alt="Róża" 
                      className="w-full aspect-square object-cover rounded-lg border-2 border-chart-2"
                    />
                    <span className="absolute -top-2 -left-2 bg-chart-2 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Róża</p>
                </div>
                <div className="text-center">
                  <div className="relative">
                    <img 
                      src={chocolateImage} 
                      alt="Czekolada" 
                      className="w-full aspect-square object-cover rounded-lg border-2 border-chart-2"
                    />
                    <span className="absolute -top-2 -left-2 bg-chart-2 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">4</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Czekolada</p>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <strong>Ważne:</strong> Zapamiętaj tę kolejność! Przy każdym logowaniu będziesz musiał kliknąć obrazki w tej samej kolejności: Piesek, Chatbot, Róża, Czekolada.
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setPicturePasswordDialogOpen(false)}
                data-testid="button-cancel-picture-2fa"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={() => enablePicture2FAMutation.mutate()}
                disabled={enablePicture2FAMutation.isPending}
                data-testid="button-confirm-picture-2fa"
              >
                {enablePicture2FAMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Aktywacja...
                  </>
                ) : (
                  "Aktywuj hasło obrazkowe"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Password Change Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Zmiana hasła
            </DialogTitle>
            <DialogDescription>
              Wprowadź aktualne hasło i ustaw nowe
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">Aktualne hasło</Label>
              <Input
                id="current-password"
                type="password"
                placeholder="Wprowadź aktualne hasło"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                data-testid="input-current-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Nowe hasło</Label>
              <Input
                id="new-password"
                type="password"
                placeholder="Wprowadź nowe hasło (min. 4 znaki)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                data-testid="input-new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Potwierdź nowe hasło</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Powtórz nowe hasło"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                data-testid="input-confirm-password"
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPasswordDialogOpen(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
                data-testid="button-cancel-password"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={handleChangePassword}
                disabled={changePasswordMutation.isPending}
                data-testid="button-confirm-password"
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Zmiana...
                  </>
                ) : (
                  "Zmień hasło"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Phone Number Dialog */}
      <Dialog open={phoneDialogOpen} onOpenChange={setPhoneDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Dodaj numer telefonu MGS Messages
            </DialogTitle>
            <DialogDescription>
              Wprowadź swój numer telefonu z aplikacji MGS Messages, aby otrzymywać kody weryfikacyjne przy przelewach
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone-number">Numer telefonu</Label>
              <Input
                id="phone-number"
                placeholder="np. 123456789"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                data-testid="input-phone-number"
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPhoneDialogOpen(false);
                  setPhoneNumber("");
                }}
                data-testid="button-cancel-phone"
              >
                Anuluj
              </Button>
              <Button
                className="flex-1"
                onClick={handleSavePhone}
                disabled={updatePhoneMutation.isPending || !phoneNumber.trim()}
                data-testid="button-confirm-phone"
              >
                {updatePhoneMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Zapisywanie...
                  </>
                ) : (
                  "Zapisz numer"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
