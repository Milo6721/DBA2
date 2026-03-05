import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Building2, Lock, User, Shield, Smartphone, Image, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

import dogImage from "@assets/2fa-dog.png";
import chatbotImage from "@assets/2fa-mgs-chatbot.png";
import roseImage from "@assets/2fa-rose.png";
import chocolateImage from "@assets/2fa-chocolate.png";

const PICTURE_OPTIONS = [
  { id: 1, src: dogImage, label: "Piesek" },
  { id: 2, src: chatbotImage, label: "Chatbot" },
  { id: 3, src: roseImage, label: "Róża" },
  { id: 4, src: chocolateImage, label: "Czekolada" },
];

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const [requires2FA, setRequires2FA] = useState(false);
  const [twoFactorType, setTwoFactorType] = useState<"totp" | "picture">("totp");
  const [totpCode, setTotpCode] = useState("");
  
  const [shuffledPictures, setShuffledPictures] = useState<typeof PICTURE_OPTIONS>([]);
  const [selectedSequence, setSelectedSequence] = useState<number[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        title: "Błąd",
        description: "Wprowadź login i hasło",
        variant: "destructive",
      });
      return;
    }

    if (requires2FA) {
      if (twoFactorType === "totp" && !totpCode) {
        toast({
          title: "Błąd",
          description: "Wprowadź kod 2FA",
          variant: "destructive",
        });
        return;
      }
      if (twoFactorType === "picture" && selectedSequence.length !== 4) {
        toast({
          title: "Błąd",
          description: "Kliknij wszystkie 4 obrazki we właściwej kolejności",
          variant: "destructive",
        });
        return;
      }
    }

    setIsLoading(true);
    
    const pictureSequence = twoFactorType === "picture" ? selectedSequence.join(",") : undefined;
    const result = await login(
      username, 
      password, 
      requires2FA && twoFactorType === "totp" ? totpCode : undefined,
      requires2FA && twoFactorType === "picture" ? pictureSequence : undefined
    );
    
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Zalogowano",
        description: "Witamy w DBA Business Bank",
      });
      // Small delay to ensure state is updated before redirect
      setTimeout(() => setLocation("/dashboard"), 100);
      return;
    } else if (result.requires2FA) {
      setRequires2FA(true);
      setTwoFactorType(result.twoFactorType || "totp");
      
      if (result.twoFactorType === "picture") {
        setShuffledPictures(shuffleArray(PICTURE_OPTIONS));
        setSelectedSequence([]);
        toast({
          title: "Wymagane hasło obrazkowe",
          description: "Kliknij obrazki we właściwej kolejności",
        });
      } else {
        toast({
          title: "Wymagana weryfikacja 2FA",
          description: "Wprowadź kod z aplikacji uwierzytelniającej",
        });
      }
    } else {
      if (twoFactorType === "picture" && requires2FA) {
        setSelectedSequence([]);
        setShuffledPictures(shuffleArray(PICTURE_OPTIONS));
      }
      toast({
        title: "Błąd logowania",
        description: result.error || "Nieprawidłowy login lub hasło",
        variant: "destructive",
      });
    }
  };

  const handlePictureClick = (pictureId: number) => {
    if (selectedSequence.length < 4 && !selectedSequence.includes(pictureId)) {
      setSelectedSequence([...selectedSequence, pictureId]);
    }
  };

  const handleRemoveFromSequence = (index: number) => {
    setSelectedSequence(selectedSequence.filter((_, i) => i !== index));
  };

  const handleBack = () => {
    setRequires2FA(false);
    setTotpCode("");
    setSelectedSequence([]);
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
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-2">
              {requires2FA ? (
                twoFactorType === "picture" ? (
                  <Image className="h-8 w-8 text-primary" />
                ) : (
                  <Smartphone className="h-8 w-8 text-primary" />
                )
              ) : (
                <Building2 className="h-8 w-8 text-primary" />
              )}
            </div>
            <CardTitle className="text-2xl font-bold">
              {requires2FA 
                ? (twoFactorType === "picture" ? "Hasło obrazkowe" : "Weryfikacja 2FA") 
                : "DBA Business Bank"}
            </CardTitle>
            <CardDescription>
              {requires2FA 
                ? (twoFactorType === "picture" 
                    ? "Kliknij obrazki we właściwej kolejności" 
                    : "Wprowadź 6-cyfrowy kod z aplikacji uwierzytelniającej")
                : "Business & Development Banking"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!requires2FA ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="username">Login</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="username"
                        type="text"
                        placeholder="Wprowadź login"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="pl-10"
                        data-testid="input-username"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Hasło</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Wprowadź hasło"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        data-testid="input-password"
                      />
                    </div>
                  </div>
                </>
              ) : twoFactorType === "totp" ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-accent/50">
                    <div className="flex items-center gap-3">
                      <Shield className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Uwierzytelnianie dwuskładnikowe</p>
                        <p className="text-sm text-muted-foreground">
                          Otwórz Google Authenticator lub Authy i wprowadź aktualny kod
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="totp">Kod weryfikacyjny</Label>
                    <Input
                      id="totp"
                      type="text"
                      placeholder="000000"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="text-center text-2xl tracking-[0.5em] font-mono"
                      maxLength={6}
                      autoFocus
                      data-testid="input-totp"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-accent/50">
                    <div className="flex items-center gap-3">
                      <Image className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Hasło obrazkowe</p>
                        <p className="text-sm text-muted-foreground">
                          Kliknij obrazki we właściwej kolejności (4 obrazki)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Wybrana kolejność ({selectedSequence.length}/4):</Label>
                    <div className="flex gap-2 min-h-[48px] p-2 rounded-lg bg-muted/50 border">
                      {selectedSequence.length === 0 ? (
                        <span className="text-muted-foreground text-sm flex items-center">
                          Kliknij obrazki poniżej...
                        </span>
                      ) : (
                        selectedSequence.map((id, index) => {
                          const picture = PICTURE_OPTIONS.find(p => p.id === id);
                          return (
                            <div 
                              key={index} 
                              className="relative group"
                              onClick={() => handleRemoveFromSequence(index)}
                            >
                              <img
                                src={picture?.src}
                                alt={picture?.label}
                                className="w-10 h-10 object-cover rounded cursor-pointer border-2 border-chart-2"
                              />
                              <span className="absolute -top-1 -left-1 bg-chart-2 text-white w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold">
                                {index + 1}
                              </span>
                              <div className="absolute inset-0 bg-destructive/50 rounded opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <X className="h-4 w-4 text-white" />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {shuffledPictures.map((picture) => {
                      const isSelected = selectedSequence.includes(picture.id);
                      return (
                        <button
                          key={picture.id}
                          type="button"
                          onClick={() => handlePictureClick(picture.id)}
                          disabled={isSelected}
                          className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                            isSelected 
                              ? "border-chart-2 opacity-50 cursor-not-allowed" 
                              : "border-border hover:border-primary cursor-pointer hover:scale-[1.02]"
                          }`}
                          data-testid={`button-picture-${picture.id}`}
                        >
                          <img
                            src={picture.src}
                            alt={picture.label}
                            className="w-full h-full object-cover"
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-chart-2/30 flex items-center justify-center">
                              <span className="bg-chart-2 text-white w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold">
                                {selectedSequence.indexOf(picture.id) + 1}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || (requires2FA && twoFactorType === "picture" && selectedSequence.length !== 4)}
                data-testid="button-login"
              >
                {isLoading ? "Weryfikacja..." : "Zaloguj się"}
              </Button>
              
              {requires2FA && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleBack}
                  data-testid="button-back"
                >
                  Wróć
                </Button>
              )}
            </form>

            {!requires2FA && (
              <>
                <div className="mt-6 text-center">
                  <p className="text-sm text-muted-foreground mb-2">Nie masz konta?</p>
                  <Button
                    variant="outline"
                    onClick={() => setLocation("/register")}
                    className="w-full"
                    data-testid="button-register-link"
                  >
                    Zarejestruj się
                  </Button>
                </div>

                <div className="mt-6 pt-4 border-t">
                  <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <Shield className="h-3 w-3" />
                    <span>Bezpieczne połączenie SSL</span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </main>

      <footer className="p-4 text-center text-sm text-muted-foreground border-t">
        <p>DBA Business & Development Bank - Waluta MGS</p>
      </footer>
    </div>
  );
}
