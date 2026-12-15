"use client";

import { useState, useEffect, useRef } from "react";
import { productsApi, categoriesApi, ordersApi, adminToken, Product, Category, Order, ProductInput, formatPrice } from "@/lib/api";

type Tab = "products" | "orders";
type ModalMode = "create" | "edit";
/** checking: asking the server; needed: ask for the token; locked: server has no token set. */
type Access = "checking" | "ok" | "needed" | "locked";

const EMPTY_FORM = {
  name: "", description: "", price: "", original_price: "",
  category_id: "", stock: "", sizes: "", is_featured: false, image_data: "",
};

/** Our own image endpoint is not something to paste back as an image URL. */
const isOwnImageUrl = (url: string | null) => !!url && /\/api\/products\/\d+\/image$/.test(url);

export default function AdminPage() {
  const [access, setAccess] = useState<Access>("checking");
  const [accessError, setAccessError] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; mode: ModalMode; product?: Product }>({ open: false, mode: "create" });
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageChanged, setImageChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  /** Returns false (and shows the token form) when the server refuses the token. */
  const checkAuth = (status: number, error?: string): boolean => {
    if (status === 401) {
      const hadToken = adminToken.get() !== null;
      adminToken.clear();
      setAccess("needed");
      setAccessError(hadToken ? "Mã quản lý không còn đúng. Nhập lại mã để tiếp tục." : "");
      return false;
    }
    if (status === 503) {
      setAccess("locked");
      setAccessError(error ?? "");
      return false;
    }
    return true;
  };

  const fetchData = async () => {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([productsApi.list({ limit: 100 }), categoriesApi.list()]);
    setProducts(pRes.data ?? []);
    setCategories(cRes.data ?? []);
    setLoading(false);
  };

  const fetchOrders = async (): Promise<boolean> => {
    const res = await ordersApi.list();
    if (!checkAuth(res.status, res.error)) return false;
    setOrders(res.data ?? []);
    return true;
  };

  const start = async () => {
    setAccess("checking");
    if (await fetchOrders()) {
      setAccess("ok");
      fetchData();
    }
  };

  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab === "orders" && access === "ok") fetchOrders();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    adminToken.set(tokenInput.trim());
    const res = await ordersApi.list();
    if (res.status === 401) {
      adminToken.clear();
      setAccessError("Mã quản lý không đúng. Kiểm tra lại ADMIN_TOKEN rồi nhập lại.");
      return;
    }
    if (!checkAuth(res.status, res.error)) return;
    setOrders(res.data ?? []);
    setTokenInput("");
    setAccessError("");
    setAccess("ok");
    fetchData();
  };

  const signOut = () => {
    adminToken.clear();
    setAccess("needed");
    setOrders([]);
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setImagePreview("");
    setImageChanged(false);
    setModal({ open: true, mode: "create" });
  };

  const openEdit = (p: Product) => {
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: String(p.price),
      original_price: String(p.original_price ?? ""),
      category_id: String(p.category_id ?? ""),
      stock: String(p.stock),
      sizes: p.sizes.join(", "),
      is_featured: p.is_featured,
      image_data: isOwnImageUrl(p.image_url) ? "" : p.image_url ?? "",
    });
    setImagePreview(p.image_url ?? "");
    setImageChanged(false);
    setModal({ open: true, mode: "edit", product: p });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Ảnh lớn hơn 5MB. Chọn ảnh nhỏ hơn.", "error");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImagePreview(result);
      setImageChanged(true);
      setForm((f) => ({ ...f, image_data: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price) {
      showToast("Nhập tên và giá bán trước khi lưu", "error");
      return;
    }
    setSaving(true);
    const payload: ProductInput = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(form.price),
      original_price: form.original_price ? Number(form.original_price) : null,
      category_id: form.category_id ? parseInt(form.category_id) : null,
      stock: form.stock ? parseInt(form.stock) : 0,
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      is_featured: form.is_featured,
    };
    // Only send the image when it changed, so an untouched upload stays as it is.
    if (modal.mode === "create" || imageChanged) payload.image_data = form.image_data || null;

    const res = modal.mode === "create"
      ? await productsApi.create(payload)
      : await productsApi.update(modal.product!.id, payload);
    setSaving(false);
    if (!checkAuth(res.status, res.error)) return;

    if (res.success) {
      showToast(modal.mode === "create" ? "Đã thêm sản phẩm" : "Đã lưu thay đổi");
      setModal({ open: false, mode: "create" });
      fetchData();
    } else {
      showToast(res.error ?? "Chưa lưu được sản phẩm", "error");
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Xóa sản phẩm "${name}"? Không hoàn tác được.`)) return;
    const res = await productsApi.delete(id);
    if (!checkAuth(res.status, res.error)) return;
    if (res.success) { showToast("Đã xóa sản phẩm"); fetchData(); }
    else showToast(res.error ?? "Chưa xóa được sản phẩm", "error");
  };

  const handleStatusChange = async (orderId: number, status: string) => {
    const res = await ordersApi.updateStatus(orderId, status);
    if (!checkAuth(res.status, res.error)) return;
    if (!res.success) showToast(res.error ?? "Chưa đổi được trạng thái", "error");
    else showToast(status === "cancelled" ? "Đã hủy đơn, hàng đã trả lại tồn kho" : "Đã cập nhật trạng thái");
    fetchOrders();
    fetchData();
  };

  const STATUS_LABELS: Record<string, string> = {
    pending: "Chờ xác nhận", confirmed: "Đã xác nhận",
    shipping: "Đang giao", delivered: "Đã giao", cancelled: "Đã hủy",
  };

  if (access !== "ok") {
    return (
      <div className="page wrap">
        <div className="page-head">
          <div>
            <h1>Quản lý cửa hàng</h1>
            <p>Khu vực này chỉ dành cho người quản lý cửa hàng.</p>
          </div>
        </div>
        {access === "checking" && <p className="muted">Đang kiểm tra quyền truy cập…</p>}
        {access === "locked" && (
          <div className="notice notice-error" role="alert" style={{ maxWidth: "60ch" }}>
            {accessError || "Máy chủ chưa cấu hình ADMIN_TOKEN."} Đặt ADMIN_TOKEN cho backend
            (file backend/.dev.vars khi chạy local, hoặc wrangler secret put ADMIN_TOKEN khi deploy) rồi tải lại trang.
          </div>
        )}
        {access === "needed" && (
          <form onSubmit={submitToken} style={{ maxWidth: 420, display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="field">
              <label htmlFor="admin-token">Mã quản lý</label>
              <input
                id="admin-token"
                className="input"
                type="password"
                autoComplete="current-password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                aria-invalid={accessError ? true : undefined}
                aria-describedby={accessError ? "token-error" : "token-hint"}
              />
              {accessError
                ? <span id="token-error" className="field-error">{accessError}</span>
                : <span id="token-hint" className="hint">Là giá trị ADMIN_TOKEN đã đặt cho backend. Mã chỉ lưu trong tab này.</span>}
            </div>
            <button className="btn btn-primary" type="submit" disabled={!tokenInput.trim()}>Mở trang quản lý</button>
          </form>
        )}
      </div>
    );
  }

  return (
    <>
      <style>{`
        .admin-stats { display: grid; grid-template-columns: repeat(4, 1fr); border-block: 1.5px solid var(--indigo); margin-bottom: 32px; }
        .admin-stats > div { padding: 18px 20px; }
        .admin-stats > div + div { border-left: 1px solid var(--line); }
        .admin-stats dt { font-size: var(--fs-sm); color: var(--ink-soft); }
        .admin-stats dd { font-size: var(--fs-xl); font-weight: 800; font-variation-settings: "wdth" 70; font-variant-numeric: tabular-nums; }
        .tab-bar { display: flex; gap: 4px; margin-bottom: 20px; }
        .tab-btn { min-height: 40px; padding: 0 16px; border-radius: var(--r-sm); font-weight: 650; }
        .tab-btn:hover { background: rgba(31,43,92,0.06); }
        .tab-btn[aria-selected="true"] { background: var(--indigo); color: #fff; }
        .admin-table-wrap { background: var(--surface); overflow-x: auto; border-top: 1.5px solid var(--indigo); }
        .admin-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
        .admin-table th { padding: 12px 16px; text-align: left; font-size: var(--fs-sm); font-weight: 650; color: var(--ink-soft); border-bottom: 1px solid var(--line); white-space: nowrap; }
        .admin-table td { padding: 12px 16px; border-bottom: 1px solid var(--line); font-size: var(--fs-sm); vertical-align: middle; }
        .admin-table tr:hover td { background: #fafbfc; }
        .table-img { width: 44px; height: 58px; border-radius: var(--r-sm); overflow: hidden; background: var(--img-bg); flex-shrink: 0; }
        .table-img img { width: 100%; height: 100%; object-fit: cover; }
        .table-name { font-weight: 650; max-width: 260px; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(20,29,64,0.55); display: flex; align-items: center; justify-content: center; z-index: 200; padding: 20px; }
        .modal-box { background: var(--surface); border-top: 4px solid var(--indigo); width: 100%; max-width: 640px; max-height: 90vh; overflow-y: auto; }
        .modal-header { padding: 20px 24px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; background: var(--surface); z-index: 1; }
        .modal-header h3 { font-size: var(--fs-lg); }
        .modal-body { padding: 24px; display: flex; flex-direction: column; gap: 20px; }
        .modal-footer { padding: 16px 24px; border-top: 1px solid var(--line); display: flex; gap: 12px; justify-content: flex-end; position: sticky; bottom: 0; background: var(--surface); }
        .img-upload-area { border: 1.5px dashed var(--line-strong); border-radius: var(--r-sm); padding: 20px; text-align: center; cursor: pointer; width: 100%; }
        .img-upload-area:hover { border-color: var(--indigo); }
        .img-preview { width: 100%; max-height: 220px; object-fit: contain; }
        .status-select { min-height: 36px; padding: 4px 36px 4px 10px; font-size: var(--fs-sm); width: auto; }
        @media (max-width: 720px) {
          .admin-stats { grid-template-columns: 1fr 1fr; }
          .admin-stats > div:nth-child(3) { border-left: 0; }
        }
      `}</style>

      <div className="page">
        <div className="wrap">
          <div className="page-head">
            <div>
              <h1>Quản lý cửa hàng</h1>
              <p>Thêm, sửa sản phẩm và cập nhật trạng thái đơn hàng.</p>
            </div>
            <button className="btn btn-quiet btn-sm" onClick={signOut}>Khóa trang quản lý</button>
          </div>

          <dl className="admin-stats">
            <div><dt>Sản phẩm</dt><dd>{products.length}</dd></div>
            <div><dt>Danh mục</dt><dd>{categories.length}</dd></div>
            <div><dt>Đơn hàng</dt><dd>{orders.length}</dd></div>
            <div>
              <dt>Doanh thu (trừ đơn hủy)</dt>
              <dd>{formatPrice(orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0))}</dd>
            </div>
          </dl>

          <div className="tab-bar" role="tablist" aria-label="Khu vực quản lý">
            <button role="tab" className="tab-btn" aria-selected={tab === "products"} onClick={() => setTab("products")}>
              Sản phẩm
            </button>
            <button role="tab" className="tab-btn" aria-selected={tab === "orders"} onClick={() => setTab("orders")}>
              Đơn hàng
            </button>
          </div>

          {/* Products Tab */}
          {tab === "products" && (
            <>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "16px" }}>
                <button className="btn btn-primary" onClick={openCreate}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  Thêm sản phẩm
                </button>
              </div>

              <div className="admin-table-wrap">
                {loading ? (
                  <div style={{ padding: "40px", textAlign: "center", color: "var(--ink-soft)" }}>Đang tải…</div>
                ) : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Sản phẩm</th>
                        <th>Giá</th>
                        <th>Danh mục</th>
                        <th>Tồn kho</th>
                        <th>Trang chủ</th>
                        <th><span className="sr-only">Thao tác</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                              <div className="table-img">
                                {p.image_url
                                  ? <img src={p.image_url} alt="" />
                                  : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px" }}>Không ảnh</div>
                                }
                              </div>
                              <span className="table-name">{p.name}</span>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: "var(--indigo)" }}>{formatPrice(p.price)}</div>
                            {p.original_price && (
                              <div style={{ fontSize: "12px", color: "var(--ink-soft)", textDecoration: "line-through" }}>
                                {formatPrice(p.original_price)}
                              </div>
                            )}
                          </td>
                          <td style={{ color: "var(--ink-soft)" }}>{p.category_name ?? "—"}</td>
                          <td>
                            <span style={{ color: p.stock === 0 ? "var(--thread)" : p.stock < 10 ? "var(--tape-deep)" : "var(--ok)", fontWeight: 600 }}>
                              {p.stock}
                            </span>
                          </td>
                          <td>
                            {p.is_featured ? <span>Có</span> : <span style={{ color: "var(--ink-soft)" }}>—</span>}
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "8px" }}>
                              <button className="btn btn-quiet btn-sm" onClick={() => openEdit(p)}>Sửa</button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id, p.name)}>Xóa</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {products.length === 0 && (
                        <tr><td colSpan={6} style={{ textAlign: "center", padding: "40px", color: "var(--ink-soft)" }}>
                          Chưa có sản phẩm. Bấm “Thêm sản phẩm” để bắt đầu.
                        </td></tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* Orders Tab */}
          {tab === "orders" && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>#</th><th>Khách hàng</th><th>SĐT</th><th>Thành phố</th>
                    <th>Tổng</th><th>Trạng thái</th><th>Ngày</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td style={{ color: "var(--indigo)", fontWeight: 700 }}>#{o.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                        <div style={{ fontSize: "12px", color: "var(--ink-soft)" }}>{o.email}</div>
                      </td>
                      <td style={{ color: "var(--ink-soft)" }}>{o.phone}</td>
                      <td style={{ color: "var(--ink-soft)" }}>{o.city}</td>
                      <td style={{ fontWeight: 700, color: "var(--indigo)" }}>{formatPrice(o.total)}</td>
                      <td>
                        <select
                          className="input status-select"
                          aria-label={`Trạng thái đơn #${o.id}`}
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        >
                          {Object.entries(STATUS_LABELS).map(([v, l]) => (
                            <option key={v} value={v}>{l}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{ fontSize: "12px", color: "var(--ink-soft)" }}>
                        {new Date(o.created_at).toLocaleDateString("vi-VN")}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: "40px", color: "var(--ink-soft)" }}>
                      Chưa có đơn hàng nào
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal.open && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setModal({ open: false, mode: "create" }); }}>
          <div className="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h3 id="modal-title">{modal.mode === "create" ? "Thêm sản phẩm" : "Sửa sản phẩm"}</h3>
              <button className="btn btn-quiet btn-sm" onClick={() => setModal({ open: false, mode: "create" })}>Đóng</button>
            </div>

            <div className="modal-body">
              {/* Image Upload */}
              <div className="field">
                <span className="field-label">Ảnh sản phẩm</span>
                <button type="button" className="img-upload-area" onClick={() => fileRef.current?.click()}>
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="img-preview" />
                  ) : (
                    <>
                      <p style={{ color: "var(--ink-soft)", fontSize: "14px" }}>Bấm để chọn ảnh từ máy</p>
                      <p style={{ color: "var(--ink-soft)", fontSize: "12px", marginTop: "4px" }}>JPG, PNG, WEBP (tối đa 5MB)</p>
                    </>
                  )}
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
                {imagePreview && (
                  <button className="btn btn-quiet btn-sm" style={{ marginTop: "8px" }}
                    onClick={() => { setImagePreview(""); setImageChanged(true); setForm(f => ({ ...f, image_data: "" })); if (fileRef.current) fileRef.current.value = ""; }}>
                    Bỏ ảnh này
                  </button>
                )}
                <p style={{ fontSize: "12px", color: "var(--ink-soft)", marginTop: "4px" }}>
                  Hoặc dán đường dẫn ảnh:
                </p>
                <input
                  className="input"
                  aria-label="Đường dẫn ảnh"
                  placeholder="https://example.com/image.jpg"
                  value={form.image_data.startsWith("data:") ? "" : form.image_data}
                  onChange={(e) => {
                    setImageChanged(true);
                    setForm(f => ({ ...f, image_data: e.target.value }));
                    setImagePreview(e.target.value);
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="p-name">Tên sản phẩm (bắt buộc)</label>
                  <input id="p-name" className="input" placeholder="Áo Sơ Mi Trắng..." value={form.name}
                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>

                <div className="field">
                  <label htmlFor="p-price">Giá bán, đồng (bắt buộc)</label>
                  <input id="p-price" className="input" type="number" placeholder="450000" value={form.price}
                    onChange={(e) => setForm(f => ({ ...f, price: e.target.value }))} />
                </div>

                <div className="field">
                  <label htmlFor="p-orig">Giá gốc, đồng</label>
                  <input id="p-orig" className="input" type="number" placeholder="600000" value={form.original_price}
                    onChange={(e) => setForm(f => ({ ...f, original_price: e.target.value }))} />
                </div>

                <div className="field">
                  <label htmlFor="p-cat">Danh mục</label>
                  <select id="p-cat" className="input" value={form.category_id}
                    onChange={(e) => setForm(f => ({ ...f, category_id: e.target.value }))}>
                    <option value="">-- Chọn danh mục --</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="p-stock">Tồn kho</label>
                  <input id="p-stock" className="input" type="number" placeholder="50" value={form.stock}
                    onChange={(e) => setForm(f => ({ ...f, stock: e.target.value }))} />
                </div>

                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="p-sizes">Size, cách nhau bằng dấu phẩy</label>
                  <input id="p-sizes" className="input" placeholder="S, M, L, XL hoặc 28, 29, 30, 31" value={form.sizes}
                    onChange={(e) => setForm(f => ({ ...f, sizes: e.target.value }))} />
                </div>

                <div className="field" style={{ gridColumn: "1 / -1" }}>
                  <label htmlFor="p-desc">Mô tả</label>
                  <textarea id="p-desc" className="input" rows={3} placeholder="Mô tả chi tiết sản phẩm..."
                    value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                    style={{ resize: "vertical" }} />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <input type="checkbox" id="is_featured" checked={form.is_featured}
                    onChange={(e) => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                    style={{ width: "16px", height: "16px", accentColor: "var(--indigo)" }} />
                  <label htmlFor="is_featured" style={{ fontSize: "14px", cursor: "pointer" }}>
                    Hiện trong mục “Được chọn nhiều” ở trang chủ
                  </label>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-quiet" onClick={() => setModal({ open: false, mode: "create" })}>Hủy</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? "Đang lưu…" : modal.mode === "create" ? "Thêm sản phẩm" : "Lưu thay đổi"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast${toast.type === "error" ? " toast-error" : ""}`} role="status">
          {toast.msg}
        </div>
      )}
    </>
  );
}
