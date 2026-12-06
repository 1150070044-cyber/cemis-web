export interface UserProfile {
  id: number;
  tenDangNhap: string;
  hoTen: string;
  email: string;
  soDienThoai?: string;
  idVaiTro: number;
  maVaiTro: string;
  tenVaiTro: string;
  idToChuc?: number;
  tenToChuc?: string;
  trangThai: string;
  duongDanChuKyAnh?: string;
}

export interface ToChuc {
  id: number;
  maToChuc: string;
  tenToChuc: string;
  loaiToChuc: string;
  idToChucCha?: number;
  tenToChucCha?: string;
  diaChi?: string;
  dienTichSanM2?: number;
  soNhanVien?: number;
  trangThai?: string;
  chiNhanhCon?: ToChuc[];
}

export interface DanhMucNguon {
  id: number;
  maNguon: string;
  tenNguon: string;
  phamVi: string;
  phanLoai: string;
  donViTinhChuan: string;
  moTa?: string;
}

export interface HeSoGwp {
  id: number;
  phienBanIpcc: string;
  gwpCo2?: number;
  gwpCh4: number;
  gwpN2o: number;
  ghiChu?: string;
}

export interface HeSoPhatThai {
  id: number;
  idNguonPhatThai: number;
  maNguon: string;
  tenNguon: string;
  phamVi: string;
  idGwp?: number;
  phienBanGwp?: string;
  tenHeSo: string;
  nguonGoc: string;
  namApDung: number;
  heSoCo2?: number;
  heSoCh4?: number;
  heSoN2o?: number;
  tongHeSoCo2e: number;
  tongHeSoCo2eDaLuu?: number;
  coSaiLechHeSo?: boolean;
  donViHeSo: string;
  apDung?: boolean;
  ghiChu?: string;
}

export interface KyBaoCao {
  id: number;
  idToChuc: number;
  tenToChuc: string;
  tenKy: string;
  thang?: number;
  quy?: number;
  nam: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  trangThaiKhoaSo?: string;
  tongPhatThaiTanCo2e: number;
}

export interface FileMinhChung {
  id: number;
  idDuLieuHoatDong: number;
  tenFile: string;
  duongDanFile: string;
  loaiFile?: string;
  dungLuongKb?: number;
  ghiChu?: string;
}

export interface DuLieuHoatDong {
  id: number;
  idToChuc: number;
  tenToChuc: string;
  idKyBaoCao: number;
  tenKyBaoCao: string;
  idNguonPhatThai: number;
  maNguon: string;
  tenNguon: string;
  phamVi: string;
  idNguoiNhap: number;
  tenNguoiNhap: string;
  soLuongNhap: number;
  donViNhap: string;
  heSoQuyDoi?: number;
  soLuongQuyChuan: number;
  ngaySuDung?: string;
  soHoaDon?: string;
  ngayHoaDon?: string;
  nhaCungCap?: string;
  trangThaiDuyet?: string;
  ghiChu?: string;
  ketQuaPhatThaiTanCo2e?: number;
  congThucApDung?: string;
  heSoPhatThai?: number;
  donViHeSo?: string;
  tenNguoiPheDuyet?: string | null;
  ngayPheDuyet?: string | null;
  minhChungs: FileMinhChung[];
}

export interface DashboardSummary {
  tongPhatThaiTanCo2e: number;
  scope1TanCo2e: number;
  scope2TanCo2e: number;
  scope3TanCo2e: number;
  phanTramScope1: number;
  phanTramScope2: number;
  phanTramScope3: number;
  tongDienTieuThuKWh: number;
  tongNhienLieuLit: number;
  tongSoCoSo: number;
  soLuongCanhBaoChuaXuLy: number;
  cuongDoPhatThaiTheoSanPham: number;
  cuongDoPhatThaiTheoDoanhThu: number;
  cuongDoPhatThaiTheoDienTich: number;
  coDuLieuSanLuong?: boolean;
  coDuLieuDoanhThu?: boolean;
  coDuLieuDienTich?: boolean;
}

export interface MonthlyTrend {
  thang: string;
  scope1: number;
  scope2: number;
  scope3: number;
  tongPhatThai: number;
}

export interface EmissionBySource {
  tenNguon: string;
  phamVi: string;
  tongTanCo2e: number;
  phanTram: number;
}

export interface FacilityComparison {
  idToChuc: number;
  tenToChuc: string;
  scope1: number;
  scope2: number;
  scope3: number;
  tongPhatThai: number;
  cuongDoM2: number;
  coDienTichSan?: boolean;
}

export interface Alert {
  id: number;
  tenToChuc: string;
  tieuDe: string;
  noiDung: string;
  giaTriThucTe: number;
  giaTriDinhMuc: number;
  phanTramVuot: number;
  mucDo: string;
  ngayPhatHien: string;
  daXuLy?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
  statusCode: number;
}
