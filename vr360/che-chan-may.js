// ============================================================
// CHE CHÂN MÁY Ở ĐÁY ẢNH 360 BẰNG ĐÓA SEN (dùng chung 3 web chùa)
// Đóa sen là một tấm phẳng nằm ngang dưới chân người xem, phủ một vòng tròn
// bán kính BAN_KINH độ quanh điểm đáy. Ảnh 360 gốc giữ nguyên, không vẽ đè lên ảnh.
// Ảnh sen: sen-che-chan.webp, vẽ bằng cong-cu-ghep-360/sen-che-chan/ve_sen.py.
// Dùng: thêm senCheChan(url) vào danh sách markers của mỗi điểm (MarkersPlugin).
// ============================================================
export const BAN_KINH = 12; // độ; chân máy Insta360 trong ảnh chiếm khoảng 7-8 độ quanh đáy

export function senCheChan(src, banKinh = BAN_KINH) {
  const a = (banKinh * Math.PI) / 180;
  // 4 góc của tấm vuông ngoại tiếp vòng tròn sen, nằm trên mặt phẳng nằm ngang
  const pitch = -Math.atan(1 / (Math.SQRT2 * Math.tan(a)));
  const corner = (d) => ({ yaw: (d * Math.PI) / 180, pitch });
  return {
    id: "che-chan-may",
    imageLayer: src,
    position: [corner(-45), corner(45), corner(135), corner(225)],
    style: { cursor: "default" }, // không phải nút bấm
    zIndex: -1,
    data: { cheChan: true },
  };
}
