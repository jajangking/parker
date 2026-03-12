"use client";

import { useState, useEffect } from "react";
import { saveLaporan, updateLaporan, deleteLaporan, subscribeLaporanPerHari, Laporan, getTodayString } from "@/lib/firestore";
import Link from "next/link";

interface CsItem {
  value: number;
  isTip: boolean;
}

export default function Home() {
  const [parkirFee, setParkirFee] = useState<number>(0);
  const [csItems, setCsItems] = useState<CsItem[]>([]);
  const [tipKembalian, setTipKembalian] = useState<number>(0);
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [error, setError] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editParkirFee, setEditParkirFee] = useState<number>(0);
  const [editTotalCs, setEditTotalCs] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState<string>(getTodayString());
  const [showCustomParkir, setShowCustomParkir] = useState(false);
  const [customParkirFee, setCustomParkirFee] = useState<number>(0);

  const totalCs = csItems.reduce((sum, item) => sum + item.value, 0);
  const totalTip = csItems.filter(item => item.isTip).reduce((sum, item) => sum + item.value, 0) + tipKembalian;
  const setoran = totalCs - totalTip;
  const kembalian = setoran - parkirFee;

  const totalPendapatan = laporan.reduce((sum, lap) => sum + lap.parkirFee, 0);
  const totalTrx = laporan.length;
  const totalTipSemua = laporan.reduce((sum, lap) => sum + lap.tip, 0);

  // Subscribe to today's reports only
  useEffect(() => {
    const unsubscribe = subscribeLaporanPerHari(today, (data) => {
      setLaporan(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [today]);

  const handleParkirClick = (value: number) => {
    setParkirFee(value);
    setError("");
  };

  const handleCustomParkir = () => {
    if (customParkirFee > 0) {
      setParkirFee(customParkirFee);
      setShowCustomParkir(false);
      setCustomParkirFee(0);
      setError("");
    }
  };

  const handleCsClick = (value: number) => {
    setCsItems((prev) => [...prev, { value, isTip: false }]);
    setError("");
  };

  const handleCsRemove = (index: number) => {
    setCsItems((prev) => prev.filter((_, i) => i !== index));
    setError("");
  };

  const handleClearCs = () => {
    setCsItems([]);
    setError("");
  };

  const handleOk = async () => {
    if (parkirFee === 0 || setoran === 0) return;

    if (parkirFee > setoran) {
      setError("Uang CS tidak cukup!");
      return;
    }

    const newLaporan: Omit<Laporan, "id" | "tanggal" | "createdAt"> = {
      timestamp: new Date().toLocaleString("id-ID"),
      parkirFee,
      totalCs: setoran,
      tip: totalTip,
      kembalian,
    };

    try {
      await saveLaporan(newLaporan);
      setParkirFee(0);
      setCsItems([]);
      setTipKembalian(0);
      setError("");
    } catch (err) {
      setError("Gagal menyimpan laporan");
    }
  };

  const handlePas = () => {
    if (parkirFee === 0) return;
    setCsItems([{ value: parkirFee, isTip: false }]);
    setError("");
  };

  const handleSesiBaru = () => {
    setParkirFee(0);
    setCsItems([]);
    setTipKembalian(0);
    setError("");
  };

  const handleTipKembalian = () => {
    if (kembalian <= 0) return;
    setTipKembalian((prev) => prev + kembalian);
    setError("");
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLaporan(id);
    } catch (err) {
      setError("Gagal menghapus laporan");
    }
  };

  const handleEdit = (lap: Laporan) => {
    setEditingId(lap.id || null);
    setEditParkirFee(lap.parkirFee);
    setEditTotalCs(lap.totalCs);
  };

  const handleSaveEdit = async (id: string) => {
    const kembalianEdit = editTotalCs - editParkirFee;
    try {
      await updateLaporan(id, {
        parkirFee: editParkirFee,
        totalCs: editTotalCs,
        kembalian: kembalianEdit,
      });
      setEditingId(null);
      setEditParkirFee(0);
      setEditTotalCs(0);
    } catch (err) {
      setError("Gagal mengupdate laporan");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditParkirFee(0);
    setEditTotalCs(0);
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(num);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black">
        <p className="text-zinc-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-black font-sans pb-64">
      {/* Header */}
      <header className="flex w-full items-center justify-between px-6 pt-8 pb-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Parker</h1>
          <p className="text-xs text-zinc-500 mt-1">{formatDate(today)}</p>
        </div>
        <Link
          href="/riwayat"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm text-zinc-400 hover:border-zinc-500 hover:text-white transition-all"
        >
          📄 Riwayat
        </Link>
      </header>

      {/* Display */}
      <main className="w-full px-6">
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900 px-6 py-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500">Parkir</span>
            <span className="text-xl font-medium text-white">{formatRupiah(parkirFee)}</span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-sm text-zinc-500">Setoran</span>
            <span className="text-xl font-medium text-white">{formatRupiah(setoran)}</span>
          </div>
          {totalTip > 0 && (
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-amber-500">Tip</span>
              <span className="text-xl font-medium text-amber-400">{formatRupiah(totalTip)}</span>
            </div>
          )}
          <div className="my-4 h-px w-full bg-zinc-800" />
          <div className="flex items-center justify-between">
            <span className="text-sm text-zinc-500">Kembalian</span>
            <span className={`text-3xl font-bold ${kembalian >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {formatRupiah(kembalian)}
            </span>
          </div>
          {error && (
            <div className="mt-4 rounded-xl border border-red-800 bg-red-900 px-4 py-3 text-center text-sm text-red-400">
              {error}
            </div>
          )}
        </div>
      </main>

      {/* Parkir Fee Buttons */}
      <section className="w-full px-6 mt-6">
        <p className="mb-3 text-xs uppercase tracking-wider text-zinc-500 text-center">Biaya Parkir</p>
        <div className="mx-auto grid max-w-2xl grid-cols-5 gap-2">
          {[3000, 5000, 7000, 9000, 11000, 13000, 15000, 17000, 19000, 21000].map((val) => (
            <button
              key={val}
              onClick={() => handleParkirClick(val)}
              className={`rounded-xl px-4 py-4 text-lg font-semibold transition-all ${
                parkirFee === val
                  ? "bg-white text-black"
                  : "border border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-white"
              }`}
            >
              {val / 1000}k
            </button>
          ))}
          <button
            onClick={() => setShowCustomParkir(!showCustomParkir)}
            className={`rounded-xl px-4 py-4 text-lg font-semibold transition-all border ${
              showCustomParkir
                ? "border-zinc-500 bg-zinc-800 text-white"
                : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-white"
            }`}
          >
            ✏️
          </button>
        </div>
        {showCustomParkir && (
          <div className="mx-auto mt-3 flex max-w-2xl items-center gap-2">
            <input
              type="number"
              value={customParkirFee || ""}
              onChange={(e) => setCustomParkirFee(Number(e.target.value))}
              placeholder="Masukkan nominal..."
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-4 text-lg text-white placeholder-zinc-500 focus:border-zinc-500 focus:outline-none"
              autoFocus
            />
            <button
              onClick={handleCustomParkir}
              disabled={customParkirFee <= 0}
              className="rounded-xl bg-emerald-600 px-6 py-4 text-lg font-bold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
            >
              OK
            </button>
          </div>
        )}
      </section>

      {/* Uang CS Buttons + Actions - Fixed at bottom */}
      <footer className="fixed bottom-0 left-0 right-0 bg-black border-t border-zinc-800 px-6 py-4">
        <div className="mx-auto max-w-2xl space-y-3">
          {/* Kombinasi Chips */}
          {csItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {csItems.map((item, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs ${
                    item.isTip
                      ? "border-amber-700 bg-amber-900/30 text-amber-400"
                      : "border-zinc-700 bg-zinc-800 text-zinc-400"
                  }`}
                >
                  <span className="font-semibold">
                    {item.isTip ? "T" : ""}{item.value >= 1000 ? `${item.value / 1000}k` : item.value}
                  </span>
                  <button
                    onClick={() => handleCsRemove(index)}
                    className="text-zinc-600 hover:text-red-400"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button onClick={handleClearCs} className="text-xs text-zinc-500 hover:text-red-400 ml-2">
                Clear all
              </button>
            </div>
          )}

          {/* Tip Kembalian Chip */}
          {tipKembalian > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-amber-700 bg-amber-900/30 px-3.5 py-1.5 text-xs text-amber-400">
                <span className="font-semibold">💰 Tip {tipKembalian >= 1000 ? `${tipKembalian / 1000}k` : tipKembalian}</span>
                <button
                  onClick={() => setTipKembalian(0)}
                  className="text-amber-600 hover:text-red-400"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {/* CS Denom Buttons */}
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider text-zinc-500 text-center">Uang CS</p>
            <div className="grid grid-cols-4 gap-2">
              {[1000, 2000, 5000, 10000, 20000, 50000].map((val) => (
                <button
                  key={val}
                  onClick={() => handleCsClick(val)}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-4 text-lg font-semibold text-zinc-400 hover:border-emerald-500 hover:text-emerald-400 active:scale-95 transition-all"
                >
                  +{val >= 1000 ? `${val / 1000}k` : val}
                </button>
              ))}
              <button
                onClick={() => handleCsClick(100000)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-4 text-lg font-semibold text-zinc-400 hover:border-emerald-500 hover:text-emerald-400 active:scale-95 transition-all"
              >
                +100k
              </button>
              {kembalian > 0 && (
                <button
                  onClick={handleTipKembalian}
                  className="rounded-xl border border-amber-700 bg-amber-900/20 px-4 py-4 text-lg font-semibold text-amber-400 hover:border-amber-500 hover:bg-amber-900/30 active:scale-95 transition-all"
                >
                  💰 Tip
                </button>
              )}
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handlePas}
              disabled={parkirFee === 0}
              className="rounded-xl border border-zinc-700 bg-zinc-900 py-4 text-lg font-semibold text-zinc-400 hover:border-blue-500 hover:text-blue-400 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
            >
              Pas
            </button>
            <button
              onClick={handleOk}
              disabled={parkirFee === 0 || setoran === 0}
              className="rounded-xl bg-emerald-600 py-4 text-lg font-bold text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
            >
              OK
            </button>
            <button
              onClick={handleSesiBaru}
              className="rounded-xl border border-zinc-700 bg-zinc-900 py-4 text-lg font-semibold text-zinc-400 hover:border-zinc-500 hover:text-white active:scale-95 transition-all"
            >
              Sesi Baru
            </button>
          </div>
        </div>
      </footer>

      {/* Today's Summary & Reports */}
      {laporan.length > 0 && (
        <section className="w-full px-6 py-8">
          <div className="mx-auto max-w-2xl">
            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-4">
                <p className="text-xs text-zinc-500">Hari Ini</p>
                <p className="mt-1 text-lg font-bold text-emerald-400">{formatRupiah(totalPendapatan)}</p>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-4">
                <p className="text-xs text-zinc-500">Transaksi</p>
                <p className="mt-1 text-lg font-bold text-white">{totalTrx}</p>
              </div>
              <div className="rounded-xl border border-amber-800/50 bg-amber-900/20 px-4 py-4">
                <p className="text-xs text-amber-500/80">Total Tip</p>
                <p className="mt-1 text-lg font-bold text-amber-400">{formatRupiah(totalTipSemua)}</p>
              </div>
            </div>
            
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Transaksi Hari Ini</h2>
              <span className="text-xs text-zinc-500">{laporan.length} transaksi</span>
            </div>
            <div className="space-y-2">
              {laporan.map((lap) => (
                <div
                  key={lap.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3.5"
                >
                  {editingId === lap.id ? (
                    // Edit Mode
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500">{lap.timestamp}</span>
                        <button
                          onClick={handleCancelEdit}
                          className="text-xs text-zinc-500 hover:text-white"
                        >
                          Batal
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-zinc-500">Parkir</label>
                          <input
                            type="number"
                            value={editParkirFee}
                            onChange={(e) => setEditParkirFee(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-zinc-500">Setoran</label>
                          <input
                            type="number"
                            value={editTotalCs}
                            onChange={(e) => setEditTotalCs(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500">
                          Kembalian: {formatRupiah(editTotalCs - editParkirFee)}
                        </span>
                        <button
                          onClick={() => handleSaveEdit(lap.id!)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500">{lap.timestamp}</span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEdit(lap)}
                            className="text-xs text-zinc-500 hover:text-blue-400"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(lap.id!)}
                            className="text-xs text-zinc-500 hover:text-red-400"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center justify-between rounded-lg bg-zinc-800/50 px-3 py-2">
                          <span className="text-xs text-zinc-500">Parkir</span>
                          <span className="text-sm font-semibold text-white">{formatRupiah(lap.parkirFee)}</span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-zinc-800/50 px-3 py-2">
                          <span className="text-xs text-zinc-500">Uang CS</span>
                          <span className="text-sm font-semibold text-white">{formatRupiah(lap.totalCs)}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {lap.tip > 0 && (
                          <div className="flex items-center justify-between rounded-lg border border-amber-800/30 bg-amber-900/10 px-3 py-2">
                            <span className="text-xs text-amber-500">Tip</span>
                            <span className="text-sm font-semibold text-amber-400">{formatRupiah(lap.tip)}</span>
                          </div>
                        )}
                        <div className={`flex items-center justify-between rounded-lg px-3 py-2 ${lap.kembalian >= 0 ? "border border-emerald-800/30 bg-emerald-900/10" : "border border-red-800/30 bg-red-900/10"}`}>
                          <span className={`text-xs ${lap.kembalian >= 0 ? "text-emerald-500" : "text-red-500"}`}>Kembalian</span>
                          <span className={`text-sm font-bold ${lap.kembalian >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {formatRupiah(lap.kembalian)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
