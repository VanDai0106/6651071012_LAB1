# Đổi thẻ Pocket

Website giúp người chơi **Pokémon Trading Card Game Pocket** tìm nhau để trao đổi thẻ. Người dùng đăng nhu cầu (thẻ đang có, thẻ muốn nhận), người khác phản hồi, và khi hai bên thống nhất thì web cho họ biết Friend ID của nhau để kết bạn trong game.

## Về tài khoản và bảo mật

Phần "đăng nhập" của web **không phải tài khoản game** và **không liên kết với game**. Web chỉ là nơi để người chơi tìm kiếm nhu cầu trao đổi thẻ.

- Web chỉ hỏi **tên in-game** và **Friend ID** (16 chữ số), hai thông tin mà người chơi vốn đã chia sẻ công khai để kết bạn trong game.
- Web **không bao giờ** hỏi mật khẩu, email đăng nhập game, mã xác thực hay bất kỳ thông tin đăng nhập nào của Pokémon TCG Pocket.
- **Mọi giao dịch trao đổi thẻ được thực hiện hoàn toàn trong game.** Sau khi hai bên đồng ý, mỗi người tự tìm tài khoản của người kia bằng tên in-game và Friend ID, kết bạn, rồi trao đổi thẻ bằng tính năng Trade của game.
- Vì web không truy cập vào tài khoản game, rủi ro về bảo mật tài khoản game khi dùng web này là rất thấp.

Lưu ý nhỏ: tên in-game và Friend ID của bạn sẽ hiện cho người mà bạn đồng ý trao đổi (hoặc cho chủ offer nếu họ đồng ý bạn). Hãy chỉ dùng thông tin bạn thấy thoải mái chia sẻ, và không bao giờ gửi mật khẩu hay mã xác thực game cho bất kỳ ai, kể cả người trao đổi.

## Tuyên bố miễn trừ

Dự án này là sản phẩm của người hâm mộ, **không liên kết, không được tài trợ hay xác nhận** bởi The Pokémon Company, DeNA, Creatures Inc., GAME FREAK hay các bên phát hành liên quan. Pokémon và các tên, hình ảnh liên quan là tài sản của chủ sở hữu tương ứng.

## Chức năng

**Người dùng**
- Đăng ký / đăng nhập bằng tên in-game và Friend ID.
- Tạo offer gồm thẻ đang có (bắt buộc), thẻ mong muốn (không bắt buộc, có thể nhiều thẻ) và ảnh minh họa (tối đa 3 ảnh).
- Phản hồi offer của người khác bằng đúng thẻ họ mong muốn, hoặc đề xuất một thẻ khác **cùng cấp độ**.
- Chủ offer chọn một phản hồi và bấm "Đồng ý trao đổi". Offer hoàn tất và hai bên xem được Friend ID của nhau.
- Chủ offer có thể huỷ offer đang mở.

**Thẻ**
- Cấp độ, tăng dần: `•`, `••`, `•••`, `••••`, `★`, `★★`.
- Phân loại: Pokémon và Supporter (Trainer).
- Lọc các offer đang mở theo phân loại, cấp độ và tên thẻ.

## Cấu trúc thư mục

```
pokemon-trade/
├── index.html      # khung giao diện
├── css/style.css   # toàn bộ giao diện
├── js/app.js       # logic: đăng nhập, offer, phản hồi, lọc, ảnh
├── img/            # ảnh thẻ (xem bên dưới)
└── README.md
```

## Cách chạy

Không cần cài đặt gì. Mở `index.html` bằng trình duyệt. Để thử với hai người dùng, mở hai tab và đăng nhập mỗi tab bằng một Friend ID khác nhau (mỗi tab giữ tài khoản riêng).

## Thêm ảnh thẻ

Bỏ ảnh vào thư mục `img/`. Tên file là tên thẻ viết thường, bỏ dấu, nối bằng gạch ngang, đuôi `.png`.

| Tên thẻ | Tên file |
|---|---|
| Pikachu ex | `pikachu-ex.png` |
| Professor's Research | `professor-s-research.png` |

Thẻ không có ảnh sẽ hiện ô chữ cái đầu tiên.

## Giới hạn hiện tại

- Dữ liệu lưu bằng `localStorage` của trình duyệt, nên chỉ nằm trên một máy. Người dùng ở các máy khác nhau chưa thấy offer của nhau.
- `localStorage` chứa khoảng 5MB. Nếu đầy (thường do nhiều ảnh), web sẽ báo lỗi khi đăng offer.
- "Đăng nhập" chỉ dựa trên Friend ID, không có mật khẩu. Ai nhập đúng Friend ID đều vào được tài khoản trên web đó. Điều này chấp nhận được khi web chỉ chứa nhu cầu trao đổi, nhưng nếu triển khai thật nên cân nhắc thêm xác thực.

## Hướng phát triển

Để chạy cho nhiều người dùng thật, thay object `Store` ở đầu `js/app.js` bằng backend như Firebase hoặc Supabase (lưu offer và người dùng trên server, ảnh đưa lên kho lưu trữ file và chỉ lưu đường dẫn). Phần giao diện và logic còn lại không cần sửa nhiều.
