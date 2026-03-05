import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Building,
  ShoppingBag,
  Wallet,
  TrendingUp,
  DollarSign,
  Tag,
  AlertTriangle,
  MessageCircle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { Store } from "@shared/schema";

export default function Stores() {
  const { toast } = useToast();
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [buyDialogOpen, setBuyDialogOpen] = useState(false);

  const { data: balance, isLoading: balanceLoading } = useQuery<{ balance: number }>({
    queryKey: ["/api/account/balance"],
  });

  const { data: availableStores, isLoading: availableLoading } = useQuery<Store[]>({
    queryKey: ["/api/stores/available"],
  });

  const { data: ownedStores, isLoading: ownedLoading } = useQuery<Store[]>({
    queryKey: ["/api/stores/owned"],
  });

  const buyMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/buy`, {});
      return response.json();
    },
    onSuccess: (_, storeId) => {
      const store = availableStores?.find((s) => s.id === storeId);
      toast({
        title: "Sklep zakupiony!",
        description: `Kupiłeś "${store?.name}" za ${store?.price} MGS`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/stores/available"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores/owned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/account/balance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setBuyDialogOpen(false);
      setSelectedStore(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd zakupu",
        description: error.message || "Nie udało się kupić sklepu",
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

  const handleBuyClick = (store: Store) => {
    setSelectedStore(store);
    setBuyDialogOpen(true);
  };

  const confirmBuy = () => {
    if (selectedStore) {
      buyMutation.mutate(selectedStore.id);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Spożywczy":
        return <ShoppingBag className="h-4 w-4" />;
      case "Elektronika":
        return <Tag className="h-4 w-4" />;
      default:
        return <Building className="h-4 w-4" />;
    }
  };

  const totalDailyIncome = ownedStores?.reduce((sum, s) => sum + (s.isBlocked ? 0 : s.dailyIncome), 0) || 0;
  const totalStoreValue = ownedStores?.reduce((sum, s) => sum + s.price, 0) || 0;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Sklepy</h1>
        <p className="text-muted-foreground">Kupuj sklepy i zarabiaj pasywnie</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Dostępne środki</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {balanceLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono" data-testid="text-balance">
                {formatMGS(balance?.balance || 0)} MGS
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Dzienny przychód</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            {ownedLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono text-chart-2" data-testid="text-daily-income">
                +{formatMGS(totalDailyIncome)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Z {ownedStores?.length || 0} sklepów
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Wartość sklepów</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {ownedLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono" data-testid="text-store-value">
                {formatMGS(totalStoreValue)} MGS
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="available" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="available" data-testid="tab-available">
            Dostępne ({availableStores?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="owned" data-testid="tab-owned">
            Moje sklepy ({ownedStores?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="available" className="mt-6">
          {availableLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-48 w-full" />
              ))}
            </div>
          ) : availableStores && availableStores.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableStores.map((store) => (
                <Card key={store.id} className="overflow-hidden" data-testid={`store-available-${store.id}`}>
                  <div className="h-24 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <Building className="h-12 w-12 text-primary/50" />
                  </div>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-semibold truncate">{store.name}</h3>
                      <Badge variant="secondary">
                        {getCategoryIcon(store.category)}
                        <span className="ml-1">{store.category}</span>
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {store.description || "Brak opisu"}
                    </p>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Cena</p>
                        <p className="font-mono font-bold">{formatMGS(store.price)} MGS</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Dzienny przychód</p>
                        <p className="font-mono font-semibold text-chart-2">
                          +{formatMGS(store.dailyIncome)} MGS
                        </p>
                      </div>
                    </div>
                    <Button
                      className="w-full"
                      onClick={() => handleBuyClick(store)}
                      disabled={!balance || balance.balance < store.price}
                      data-testid={`button-buy-${store.id}`}
                    >
                      {balance && balance.balance >= store.price ? "Kup sklep" : "Za mało środków"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Building className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p>Brak dostępnych sklepów</p>
              <p className="text-sm">Sprawdź później</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="owned" className="mt-6">
          {ownedLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          ) : ownedStores && ownedStores.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ownedStores.map((store) => (
                <Card key={store.id} data-testid={`store-owned-${store.id}`} className={store.isBlocked ? "border-destructive/50" : ""}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg truncate">{store.name}</CardTitle>
                      <Badge variant={store.isBlocked ? "destructive" : "outline"}>
                        {store.isBlocked ? (
                          <>
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Zablokowany
                          </>
                        ) : (
                          <>
                            {getCategoryIcon(store.category)}
                            <span className="ml-1">{store.category}</span>
                          </>
                        )}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2">
                      {store.description || "Brak opisu"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {store.isBlocked ? (
                      <Alert variant="destructive" className="mb-3">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Sklep zablokowany</AlertTitle>
                        <AlertDescription className="text-sm">
                          Ten sklep został zablokowany przez administrację.
                          {store.blockReason && (
                            <span className="block mt-1 font-medium">
                              Powód: {store.blockReason}
                            </span>
                          )}
                          <span className="block mt-2 text-xs">
                            <MessageCircle className="inline h-3 w-3 mr-1" />
                            Udaj się do biura MGS po więcej informacji lub zapytaj Chatbota MGS.
                          </span>
                        </AlertDescription>
                      </Alert>
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Wartość</p>
                        <p className="font-mono font-semibold">{formatMGS(store.price)} MGS</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Dzienny przychód</p>
                        <p className={`font-mono font-bold ${store.isBlocked ? "text-destructive line-through" : "text-chart-2"}`}>
                          {store.isBlocked ? "0,00" : `+${formatMGS(store.dailyIncome)}`} MGS
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Building className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p>Nie posiadasz żadnych sklepów</p>
              <p className="text-sm">Kup sklep i zacznij zarabiać pasywnie</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Buy Confirmation Dialog */}
      <Dialog open={buyDialogOpen} onOpenChange={setBuyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Potwierdź zakup</DialogTitle>
            <DialogDescription>
              Czy na pewno chcesz kupić ten sklep?
            </DialogDescription>
          </DialogHeader>
          {selectedStore && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-accent/50">
                <h3 className="font-semibold mb-2">{selectedStore.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  {selectedStore.description}
                </p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Cena</p>
                    <p className="font-mono font-bold">{formatMGS(selectedStore.price)} MGS</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Dzienny przychód</p>
                    <p className="font-mono font-semibold text-chart-2">
                      +{formatMGS(selectedStore.dailyIncome)} MGS
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setBuyDialogOpen(false)}
                  data-testid="button-cancel-buy"
                >
                  Anuluj
                </Button>
                <Button
                  className="flex-1"
                  onClick={confirmBuy}
                  disabled={buyMutation.isPending}
                  data-testid="button-confirm-buy"
                >
                  {buyMutation.isPending ? "Kupowanie..." : "Kup sklep"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
