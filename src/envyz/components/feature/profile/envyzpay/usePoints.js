// แต้ม/วงเงิน + เงื่อนไข + ประวัติ ของคลินิกที่เลือก — GET /profile/points?shop_id= (ClinicPointInfo)
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { POINTS_EVENT } from "@/lib/clinicPointsOverrides";

export default function usePoints(shopId) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const onPointsUpdated = () => setReloadKey((k) => k + 1);
    window.addEventListener(POINTS_EVENT, onPointsUpdated);
    return () => window.removeEventListener(POINTS_EVENT, onPointsUpdated);
  }, []);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getMyPoints(shopId)
      .then((d) => !cancelled && setData(d))
      .catch((err) => {
        if (cancelled) return;
        setData(null);
        setError(err?.message || "");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [shopId, reloadKey]);

  return { data, loading, error, reload: () => setReloadKey((k) => k + 1) };
}
