import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import {
  ShieldCheck,
  Users,
  Building,
  Plus,
  Wallet,
  TrendingUp,
  Trash2,
  Pencil,
  Ban,
  Check,
  AlertTriangle,
} from "lucide-react";
import type { User, Store } from "@shared/schema";

interface StoreWithOwner extends Store {
  ownerUsername: string | null;
}

export default function Admin() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Redirect non-admins
  if (!user?.isAdmin) {
    setLocation("/dashboard");
    return null;
  }

  const { data: allUsers, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: allStores, isLoading: storesLoading } = useQuery<StoreWithOwner[]>({
    queryKey: ["/api/admin/stores-with-owners"],
  });

  const { data: stats } = useQuery<{
    totalUsers: number;
    totalStores: number;
    totalBalance: number;
  }>({
    queryKey: ["/api/admin/stats"],
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest("DELETE", `/api/admin/users/${userId}`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Użytkownik usunięty",
        description: "Konto zostało usunięte z systemu",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się usunąć użytkownika",
        variant: "destructive",
      });
    },
  });

  const handleDeleteUser = (userId: string, username: string) => {
    if (confirm(`Czy na pewno chcesz usunąć użytkownika "${username}"?`)) {
      deleteUserMutation.mutate(userId);
    }
  };

  const formatMGS = (val: number) => {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
          <ShieldCheck className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Panel Administratora</h1>
          <p className="text-muted-foreground">Zarządzaj systemem DBA Bank</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Użytkownicy</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-users">
              {stats?.totalUsers || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Zarejestrowanych kont</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Sklepy</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-stores">
              {stats?.totalStores || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">W systemie</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Łączne saldo</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono" data-testid="text-total-balance">
              {formatMGS(stats?.totalBalance || 0)} MGS
            </div>
            <p className="text-xs text-muted-foreground mt-1">Wszystkich użytkowników</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="users" className="w-full">
        <TabsList>
          <TabsTrigger value="users" data-testid="tab-users">
            <Users className="mr-2 h-4 w-4" />
            Użytkownicy
          </TabsTrigger>
          <TabsTrigger value="stores" data-testid="tab-stores">
            <Building className="mr-2 h-4 w-4" />
            Sklepy
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Lista użytkowników</CardTitle>
              <CardDescription>Zarządzaj kontami użytkowników</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : allUsers && allUsers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Użytkownik</TableHead>
                      <TableHead>Konto MGS</TableHead>
                      <TableHead className="text-right">Saldo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Akcje</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allUsers.map((u) => (
                      <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                        <TableCell className="font-medium">{u.username}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {u.mgsUsername || "-"}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatMGS(u.balance || 0)} MGS
                        </TableCell>
                        <TableCell>
                          {u.isAdmin ? (
                            <Badge variant="default">
                              <ShieldCheck className="mr-1 h-3 w-3" />
                              Admin
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Użytkownik</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!u.isAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteUser(u.id, u.username)}
                              disabled={deleteUserMutation.isPending}
                              data-testid={`button-delete-user-${u.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="mx-auto h-12 w-12 mb-3 opacity-50" />
                  <p>Brak użytkowników</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stores" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Lista sklepów</CardTitle>
                <CardDescription>Zarządzaj sklepami w systemie</CardDescription>
              </div>
              <AddStoreDialog />
            </CardHeader>
            <CardContent>
              {storesLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : allStores && allStores.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nazwa</TableHead>
                      <TableHead>Kategoria</TableHead>
                      <TableHead className="text-right">Cena</TableHead>
                      <TableHead className="text-right">Przychód/dzień</TableHead>
                      <TableHead>Właściciel</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Akcje</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allStores.map((store) => (
                      <TableRow key={store.id} data-testid={`row-store-${store.id}`}>
                        <TableCell className="font-medium">{store.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{store.category}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {formatMGS(store.price)} MGS
                        </TableCell>
                        <TableCell className="text-right font-mono text-chart-2">
                          +{formatMGS(store.dailyIncome)} MGS
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {store.ownerUsername || "Dostępny"}
                        </TableCell>
                        <TableCell>
                          {store.isBlocked ? (
                            <Badge variant="destructive">
                              <Ban className="mr-1 h-3 w-3" />
                              Zablokowany
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Aktywny</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <EditStoreDialog store={store} />
                            <BlockStoreDialog store={store} />
                            <DeleteStoreButton storeId={store.id} storeName={store.name} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Building className="mx-auto h-12 w-12 mb-3 opacity-50" />
                  <p>Brak sklepów</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AddStoreDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [dailyIncome, setDailyIncome] = useState("");
  const [category, setCategory] = useState("");

  const addStoreMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      description: string;
      price: number;
      dailyIncome: number;
      category: string;
    }) => {
      const response = await apiRequest("POST", "/api/admin/stores", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sklep dodany",
        description: `Sklep "${name}" został dodany do systemu`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setOpen(false);
      setName("");
      setDescription("");
      setPrice("");
      setDailyIncome("");
      setCategory("");
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się dodać sklepu",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !dailyIncome || !category) {
      toast({
        title: "Błąd",
        description: "Wypełnij wszystkie wymagane pola",
        variant: "destructive",
      });
      return;
    }

    addStoreMutation.mutate({
      name,
      description,
      price: parseFloat(price),
      dailyIncome: parseFloat(dailyIncome),
      category,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-store">
          <Plus className="mr-2 h-4 w-4" />
          Dodaj sklep
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dodaj nowy sklep</DialogTitle>
          <DialogDescription>
            Dodaj sklep do oferty DBA Bank
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="store-name">Nazwa sklepu *</Label>
            <Input
              id="store-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="np. Supermarket Premium"
              data-testid="input-store-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="store-description">Opis</Label>
            <Input
              id="store-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opis sklepu..."
              data-testid="input-store-description"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="store-category">Kategoria *</Label>
            <Input
              id="store-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="np. Spożywczy, Elektronika"
              data-testid="input-store-category"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="store-price">Cena (MGS) *</Label>
              <Input
                id="store-price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="100.00"
                data-testid="input-store-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-income">Przychód/dzień (MGS) *</Label>
              <Input
                id="store-income"
                type="number"
                step="0.01"
                min="0"
                value={dailyIncome}
                onChange={(e) => setDailyIncome(e.target.value)}
                placeholder="5.00"
                data-testid="input-store-income"
              />
            </div>
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={addStoreMutation.isPending}
            data-testid="button-submit-store"
          >
            {addStoreMutation.isPending ? "Dodawanie..." : "Dodaj sklep"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditStoreDialog({ store }: { store: StoreWithOwner }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(store.name);
  const [description, setDescription] = useState(store.description || "");
  const [price, setPrice] = useState(store.price.toString());
  const [dailyIncome, setDailyIncome] = useState(store.dailyIncome.toString());
  const [category, setCategory] = useState(store.category);

  const editStoreMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      description: string;
      price: number;
      dailyIncome: number;
      category: string;
    }) => {
      const response = await apiRequest("PATCH", `/api/admin/stores/${store.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sklep zaktualizowany",
        description: `Sklep "${name}" został zaktualizowany`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stores-with-owners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się zaktualizować sklepu",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !dailyIncome || !category) {
      toast({
        title: "Błąd",
        description: "Wypełnij wszystkie wymagane pola",
        variant: "destructive",
      });
      return;
    }

    editStoreMutation.mutate({
      name,
      description,
      price: parseFloat(price),
      dailyIncome: parseFloat(dailyIncome),
      category,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" data-testid={`button-edit-store-${store.id}`}>
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edytuj sklep</DialogTitle>
          <DialogDescription>Zmień dane sklepu "{store.name}"</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-store-name">Nazwa sklepu *</Label>
            <Input
              id="edit-store-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-edit-store-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-store-description">Opis</Label>
            <Input
              id="edit-store-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              data-testid="input-edit-store-description"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-store-category">Kategoria *</Label>
            <Input
              id="edit-store-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              data-testid="input-edit-store-category"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-store-price">Cena (MGS) *</Label>
              <Input
                id="edit-store-price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                data-testid="input-edit-store-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-store-income">Przychód/dzień (MGS) *</Label>
              <Input
                id="edit-store-income"
                type="number"
                step="0.01"
                min="0"
                value={dailyIncome}
                onChange={(e) => setDailyIncome(e.target.value)}
                data-testid="input-edit-store-income"
              />
            </div>
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={editStoreMutation.isPending}
            data-testid="button-submit-edit-store"
          >
            {editStoreMutation.isPending ? "Zapisywanie..." : "Zapisz zmiany"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BlockStoreDialog({ store }: { store: StoreWithOwner }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [blockReason, setBlockReason] = useState(store.blockReason || "");

  const blockStoreMutation = useMutation({
    mutationFn: async (data: { isBlocked: boolean; blockReason?: string }) => {
      const response = await apiRequest("POST", `/api/admin/stores/${store.id}/block`, data);
      return response.json();
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.isBlocked ? "Sklep zablokowany" : "Sklep odblokowany",
        description: variables.isBlocked
          ? `Sklep "${store.name}" został zablokowany`
          : `Sklep "${store.name}" został odblokowany`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stores-with-owners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się zmienić statusu sklepu",
        variant: "destructive",
      });
    },
  });

  const handleBlock = () => {
    blockStoreMutation.mutate({ isBlocked: true, blockReason });
  };

  const handleUnblock = () => {
    blockStoreMutation.mutate({ isBlocked: false });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          data-testid={`button-block-store-${store.id}`}
        >
          {store.isBlocked ? (
            <Check className="h-4 w-4 text-chart-2" />
          ) : (
            <Ban className="h-4 w-4 text-destructive" />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {store.isBlocked ? "Odblokuj sklep" : "Zablokuj sklep"}
          </DialogTitle>
          <DialogDescription>
            {store.isBlocked
              ? `Sklep "${store.name}" jest obecnie zablokowany. Czy chcesz go odblokować?`
              : `Zablokuj sklep "${store.name}" należący do ${store.ownerUsername || "nikogo"}`}
          </DialogDescription>
        </DialogHeader>
        {!store.isBlocked && (
          <div className="space-y-2">
            <Label htmlFor="block-reason">Powód blokady (opcjonalnie)</Label>
            <Input
              id="block-reason"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="np. Naruszenie regulaminu"
              data-testid="input-block-reason"
            />
          </div>
        )}
        <div className="flex gap-2 mt-4">
          {store.isBlocked ? (
            <Button
              onClick={handleUnblock}
              className="flex-1"
              disabled={blockStoreMutation.isPending}
              data-testid="button-confirm-unblock"
            >
              <Check className="mr-2 h-4 w-4" />
              {blockStoreMutation.isPending ? "Odblokowywanie..." : "Odblokuj sklep"}
            </Button>
          ) : (
            <Button
              variant="destructive"
              onClick={handleBlock}
              className="flex-1"
              disabled={blockStoreMutation.isPending}
              data-testid="button-confirm-block"
            >
              <Ban className="mr-2 h-4 w-4" />
              {blockStoreMutation.isPending ? "Blokowanie..." : "Zablokuj sklep"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteStoreButton({ storeId, storeName }: { storeId: string; storeName: string }) {
  const { toast } = useToast();

  const deleteStoreMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", `/api/admin/stores/${storeId}`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Sklep usunięty",
        description: `Sklep "${storeName}" został usunięty`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stores-with-owners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się usunąć sklepu",
        variant: "destructive",
      });
    },
  });

  const handleDelete = () => {
    if (confirm(`Czy na pewno chcesz usunąć sklep "${storeName}"?`)) {
      deleteStoreMutation.mutate();
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      disabled={deleteStoreMutation.isPending}
      data-testid={`button-delete-store-${storeId}`}
    >
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  );
}
