
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Package,
  ShoppingBag,
  CheckCircle,
  Search,
  Phone,
  XCircle,
} from "lucide-react";

import {
  getOrders,
  getGuestOrders,
  type Order,
} from "../services/orderService";

import { useAuth } from "../context/AuthContext";

const statusLabels: Record<string, string> = {
  EN_ATTENTE: "En attente",
  CONFIRMEE: "Confirmée",
  EXPEDIEE: "Expédiée",
  PARTIELLEMENT_LIVREE: "Partiellement livrée",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

const statusColors: Record<string, string> = {
  EN_ATTENTE: "bg-yellow-100 text-yellow-800",
  CONFIRMEE: "bg-blue-100 text-blue-800",
  EXPEDIEE: "bg-purple-100 text-purple-800",
  PARTIELLEMENT_LIVREE: "bg-orange-100 text-orange-800",
  LIVREE: "bg-green-100 text-green-800",
  ANNULEE: "bg-red-100 text-red-800",
};

export default function MyOrders() {
  const { user, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [telephone, setTelephone] = useState("");

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  // Charger les commandes du client connecté
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const loadOrders = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getOrders();

        const sortedOrders = [...data].sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() -
            new Date(a.createdAt ?? 0).getTime()
        );

        setOrders(sortedOrders);
      } catch (err) {
        console.error("Erreur de chargement des commandes :", err);
        setError("Impossible de récupérer vos commandes. Réessayez.");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [user, authLoading]);

  // Rechercher toutes les commandes d'un client invité
  const handleGuestSearch = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const phone = telephone.trim();

    if (!phone) {
      setError("Veuillez saisir votre numéro de téléphone.");
      return;
    }

    try {
      setSearching(true);
      setError("");
      setOrders([]);
      setSearched(false);

      const result = await getGuestOrders(phone);

      const sortedOrders = [...result].sort(
        (a, b) =>
          new Date(b.createdAt ?? 0).getTime() -
          new Date(a.createdAt ?? 0).getTime()
      );

      setOrders(sortedOrders);
      setSearched(true);
    } catch (err: any) {
      console.error("Erreur de recherche des commandes :", err);

      setOrders([]);
      setSearched(true);
      setError(
        err?.response?.data?.message ||
          "Aucune commande trouvée pour ce numéro de téléphone."
      );
    } finally {
      setSearching(false);
    }
  };

  // Affichage d'une commande
  const renderOrder = (order: Order) => {
    const status = order.statut;

    return (
      <article
        key={order.id}
        className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md md:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">Numéro de commande</p>

            <h2 className="mt-1 text-lg font-bold text-green-900">
              #{order.id}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {order.createdAt
                ? new Date(order.createdAt).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })
                : "Date non disponible"}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <span
              className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${
                statusColors[status] ?? "bg-gray-100 text-gray-700"
              }`}
            >
              {status === "EN_ATTENTE" ? (
                <Clock size={16} />
              ) : status === "LIVREE" ? (
                <CheckCircle size={16} />
              ) : status === "ANNULEE" ? (
                <XCircle size={16} />
              ) : (
                <Package size={16} />
              )}

              {statusLabels[status] ?? status}
            </span>

            <p className="text-xl font-bold text-green-900">
              {Number(order.total).toLocaleString("fr-FR")} FCFA
            </p>
          </div>
        </div>

        <div className="mt-5 border-t border-gray-100 pt-4">
          <p className="mb-3 text-sm text-gray-500">
            {order.items?.length ?? 0} article
            {(order.items?.length ?? 0) > 1 ? "s" : ""}
          </p>

          {order.items?.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 border-b border-gray-50 py-3 last:border-0"
            >
              <div className="flex items-center gap-3">
                {item.product?.image ? (
                  <img
                    src={item.product.image}
                    alt={item.product.nom}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-50">
                    <ShoppingBag className="text-green-800" />
                  </div>
                )}

                <div>
                  <p className="font-medium text-gray-800">
                    {item.product?.nom ?? `Produit #${item.productId}`}
                  </p>

                  <p className="text-sm text-gray-500">
                    Quantité : {item.quantity}
                  </p>
                </div>
              </div>

              <p className="text-sm font-semibold text-green-900">
                {(Number(item.prix) * item.quantity).toLocaleString("fr-FR")} FCFA
              </p>
            </div>
          ))}
        </div>

        {user && (
          <div className="mt-4 flex justify-end border-t border-gray-100 pt-4">
            <Link
              to={`/orders/${order.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-green-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
            >
              Voir les détails
              <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </article>
    );
  };

  if (authLoading || (user && loading)) {
    return (
      <main className="min-h-screen bg-[#FAF7F0] px-4 py-16">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-green-900 border-t-transparent" />
          <p className="mt-4 text-gray-600">
            Chargement de vos commandes...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF7F0] px-4 py-10 md:py-14">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/products"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-green-900 hover:text-green-700"
        >
          <ArrowLeft size={16} />
          Continuer mes achats
        </Link>

        <header className="mb-8">
          <p className="text-sm font-medium text-yellow-600">
            TerangaMarket
          </p>

          <h1 className="mt-1 text-3xl font-bold text-green-900 md:text-4xl">
            Mes commandes
          </h1>

          <p className="mt-2 text-gray-600">
            Retrouvez vos commandes et suivez leur évolution.
          </p>
        </header>

        {/* CLIENT NON CONNECTÉ */}
        {!user && (
          <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100">
                <ShoppingBag className="text-green-900" size={25} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-green-900">
                  Retrouver mes commandes
                </h2>

                <p className="text-sm text-gray-500">
                  Saisissez le numéro utilisé lors de votre achat.
                </p>
              </div>
            </div>

            <form onSubmit={handleGuestSearch} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Numéro de téléphone
                </label>

                <div className="relative">
                  <Phone
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    size={19}
                  />

                  <input
                    type="tel"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="Exemple : 77 000 00 00"
                    className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 outline-none transition focus:border-green-800 focus:ring-2 focus:ring-green-100"
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={searching}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-900 px-5 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {searching ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Recherche en cours...
                  </>
                ) : (
                  <>
                    <Search size={19} />
                    Retrouver mes commandes
                  </>
                )}
              </button>
            </form>
          </section>
        )}

        {/* RÉSULTATS CLIENT INVITÉ OU CONNECTÉ */}
        {(!user && searched && !error) && (
          <div className="mb-4 text-sm text-gray-600">
            {orders.length} commande{orders.length > 1 ? "s" : ""} trouvée
            {orders.length > 1 ? "s" : ""}.
          </div>
        )}

        {user && error && (
          <section className="mb-5 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </section>
        )}

        {(!user && searched && orders.length === 0 && !error) && (
          <section className="rounded-2xl bg-white px-6 py-12 text-center shadow-sm">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h2 className="mt-4 text-xl font-bold text-green-900">
              Aucune commande trouvée
            </h2>
            <p className="mt-2 text-gray-600">
              Vérifiez le numéro de téléphone utilisé lors de votre achat.
            </p>
          </section>
        )}

        {user && orders.length === 0 && !error && (
          <section className="rounded-2xl bg-white px-6 py-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <ShoppingBag className="h-8 w-8 text-green-900" />
            </div>

            <h2 className="mt-5 text-xl font-bold text-green-900">
              Aucune commande pour le moment
            </h2>

            <p className="mt-2 text-gray-600">
              Vos commandes apparaîtront ici après votre premier achat.
            </p>

            <Link
              to="/products"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-green-900 px-6 py-3 font-semibold text-white hover:bg-green-800"
            >
              Découvrir les produits
              <ArrowRight size={20} />
            </Link>
          </section>
        )}

        {orders.length > 0 && (
          <div className="space-y-4">
            {user && (
              <p className="mb-4 text-sm text-gray-600">
                {orders.length} commande{orders.length > 1 ? "s" : ""}
              </p>
            )}

            {orders.map((order) => renderOrder(order))}
          </div>
        )}

        {!user && searched && (
          <button
            type="button"
            onClick={() => {
              setOrders([]);
              setTelephone("");
              setError("");
              setSearched(false);
            }}
            className="mt-6 text-sm font-medium text-green-900 underline hover:text-green-700"
          >
            Effectuer une nouvelle recherche
          </button>
        )}
      </div>
    </main>
  );
}
