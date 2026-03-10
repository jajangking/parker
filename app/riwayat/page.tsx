"use client";

import { useState, useEffect } from "react";
import { subscribeAllTanggal, subscribeLaporanPerHari, Laporan, deleteLaporan } from "@/lib/firestore";
import Link from "next/link";

export default function RiwayatPage() {
  const [tanggalList, setTanggalList] = useState<string[]>([]);
  const [selectedTanggal, setSelectedTanggal] = useState<string>(new Date().toISOString().split("T")[0]);
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editParkirFee, setEditParkirFee] = useState<number>(0);
  const [editTotalCs, setEditTotalCs] = useState<number>(0);

  // Subscribe to all tanggal
  useEffect(() => {
    const unsubscribe = subscribeAllTanggal((dates) => {
      setTanggalList(dates);
      if (dates.length > 0 && !dates.includes(selectedTanggal)) {
        setSelectedTanggal(dates[0]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to selected tanggal's reports
  useEffect(() => {
    if (selectedTanggal) {
      setLoading(true);
      const unsubscribe = subscribeLaporanPerHari(selectedTanggal, (data) => {
        setLaporan(data);
        setLoading(false);
      });
      return () => unsubscribe();
    }
  }, [selectedTanggal]);

  const handleDelete = async (id: string) => {
    if (confirm("Hapus laporan ini?")) {
      await deleteLaporan(id);
    }
  };

  const handleEdit = (lap: Laporan) => {
    setEditingId(lap.id || null);
    setEditParkirFee(lap.parkirFee);
    setEditTotalCs(lap.totalCs);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditParkirFee(0);
    setEditTotalCs(0);
  };

  const handleSaveEdit = async (id: string) => {
    const kembalianEdit = editTotalCs - editParkirFee;
    await updateLaporan(id, {
      parkirFee: editParkirFee,
      totalCs: editTotalCs,
      kembalian: kembalianEdit,
    });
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

  const totalPendapatan = laporan.reduce((sum, lap) => sum + lap.parkirFee, 0);
  const totalTrx = laporan.length;
  const totalTipSemua = laporan.reduce((sum, lap) => sum + lap.tip, 0);

  // Import updateLaporan for edit functionality
  const updateLaporan = async (id: string, data: Partial<Laporan>) => {
    const { updateDoc, doc } = await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");
    await updateDoc(doc(db, "laporan", id), data);
  };

  return (
    <div className="flex min-h-screen flex-col bg-black font-sans">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-black/80 backdrop-blur px-6 py-4">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm text-zinc-400 hover:border-zinc-500 hover:text-white transition-all"
          >
            ← Kembali
          </Link>
          <h1 className="text-xl font-bold text-white">Riwayat</h1>
        </div>
      </header>

      {/* Date Selector */}
      <section className="px-6 py-4 border-b border-zinc-800">
        <p className="mb-3 text-xs uppercase tracking-wider text-zinc-500">Pilih Tanggal</p>
        <div className="flex flex-wrap gap-2">
          {tanggalList.length === 0 ? (
            <p className="text-sm text-zinc-500">Belum ada data</p>
          ) : (
            tanggalList.map((tgl) => (
              <button
                key={tgl}
                onClick={() => setSelectedTanggal(tgl)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                  selectedTanggal === tgl
                    ? "bg-white text-black"
                    : "border border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-white"
                }`}
              >
                {new Date(tgl).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
              </button>
            ))
          )}
        </div>
      </section>

      {/* Content */}
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-zinc-400">Loading...</p>
        </div>
      ) : laporan.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-zinc-500">Tidak ada transaksi pada tanggal ini</p>
        </div>
      ) : (
        <section className="flex-1 px-6 py-8">
          <div className="mx-auto max-w-2xl">
            {/* Date Info */}
            <p className="text-sm text-zinc-500 mb-4">{formatDate(selectedTanggal)}</p>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-4">
                <p className="text-xs text-zinc-500">Pendapatan</p>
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

            {/* Reports List */}
            <div className="space-y-2">
              {laporan.map((lap) => (
                <div
                  key={lap.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3.5"
                >
                  {editingId === lap.id ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-zinc-500">{lap.timestamp}</span>
                        <button onClick={handleCancelEdit} className="text-xs text-zinc-500 hover:text-white">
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
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-zinc-500">{lap.timestamp}</p>
                        <p className="mt-0.5 text-sm text-zinc-400">
                          Parkir: {formatRupiah(lap.parkirFee)} • Setoran: {formatRupiah(lap.totalCs)}
                          {lap.tip > 0 && (
                            <span className="ml-2 text-amber-400">• Tip: {formatRupiah(lap.tip)}</span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-semibold ${lap.kembalian >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {formatRupiah(lap.kembalian)}
                        </span>
                        <button onClick={() => handleEdit(lap)} className="text-xs text-zinc-500 hover:text-blue-400">
                          Edit
                        </button>
                        <button onClick={() => handleDelete(lap.id!)} className="text-xs text-zinc-500 hover:text-red-400">
                          Hapus
                        </button>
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
