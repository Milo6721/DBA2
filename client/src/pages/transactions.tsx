import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  List,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  Filter,
} from "lucide-react";
import type { Transaction } from "@shared/schema";

export default function Transactions() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const formatMGS = (val: number) => {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit":
      case "transfer_in":
      case "store_income":
      case "investment_return":
        return <ArrowDownLeft className="h-4 w-4 text-chart-2" />;
      case "withdrawal":
      case "transfer_out":
      case "investment":
        return <ArrowUpRight className="h-4 w-4 text-destructive" />;
      default:
        return <ArrowRightLeft className="h-4 w-4" />;
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case "deposit":
        return "Wpłata";
      case "withdrawal":
        return "Wypłata";
      case "transfer_in":
        return "Przelew przychodzący";
      case "transfer_out":
        return "Przelew wychodzący";
      case "investment":
        return "Inwestycja";
      case "investment_return":
        return "Zwrot z inwestycji";
      case "store_income":
        return "Przychód ze sklepu";
      default:
        return type;
    }
  };

  const getTypeBadge = (type: string) => {
    const isIncome = ["deposit", "transfer_in", "store_income", "investment_return"].includes(type);
    return (
      <Badge
        variant={isIncome ? "default" : "secondary"}
        className={isIncome ? "bg-chart-2/20 text-chart-2" : ""}
      >
        {getTransactionLabel(type)}
      </Badge>
    );
  };

  const filteredTransactions = transactions?.filter((tx) => {
    const matchesSearch =
      !search ||
      tx.description?.toLowerCase().includes(search.toLowerCase()) ||
      getTransactionLabel(tx.type).toLowerCase().includes(search.toLowerCase());

    const matchesType = typeFilter === "all" || tx.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const isIncome = (type: string) =>
    ["deposit", "transfer_in", "store_income", "investment_return"].includes(type);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Historia transakcji</h1>
        <p className="text-muted-foreground">Przegląd wszystkich operacji</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Szukaj transakcji..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-48" data-testid="select-type-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filtruj typ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Wszystkie</SelectItem>
                <SelectItem value="deposit">Wpłaty</SelectItem>
                <SelectItem value="withdrawal">Wypłaty</SelectItem>
                <SelectItem value="transfer_in">Przelewy przychodzące</SelectItem>
                <SelectItem value="transfer_out">Przelewy wychodzące</SelectItem>
                <SelectItem value="investment">Inwestycje</SelectItem>
                <SelectItem value="investment_return">Zwroty z inwestycji</SelectItem>
                <SelectItem value="store_income">Przychody ze sklepów</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <List className="h-5 w-5" />
            Transakcje
          </CardTitle>
          <CardDescription>
            {filteredTransactions?.length || 0} transakcji
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filteredTransactions && filteredTransactions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Typ</TableHead>
                    <TableHead>Opis</TableHead>
                    <TableHead className="text-right">Kwota</TableHead>
                    <TableHead className="text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((tx) => (
                    <TableRow key={tx.id} data-testid={`row-transaction-${tx.id}`}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center">
                            {getTransactionIcon(tx.type)}
                          </div>
                          {getTypeBadge(tx.type)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground">
                          {tx.description || "Brak opisu"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={`font-mono font-semibold ${
                            isIncome(tx.type) ? "text-chart-2" : "text-destructive"
                          }`}
                        >
                          {isIncome(tx.type) ? "+" : "-"}
                          {formatMGS(tx.amount)} MGS
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground text-sm">
                        {tx.createdAt
                          ? new Date(tx.createdAt).toLocaleDateString("pl-PL", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <List className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p>Brak transakcji</p>
              <p className="text-sm">
                {search || typeFilter !== "all"
                  ? "Nie znaleziono transakcji dla podanych filtrów"
                  : "Twoje transakcje pojawią się tutaj"}
              </p>
              {(search || typeFilter !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearch("");
                    setTypeFilter("all");
                  }}
                  data-testid="button-clear-filters"
                >
                  Wyczyść filtry
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
