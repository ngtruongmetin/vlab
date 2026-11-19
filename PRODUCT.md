# ĐẶC TẢ YÊU CẦU SẢN PHẨM
## NỀN TẢNG HỌC TẬP NGỮ VĂN THCS
**Tích hợp Hộp Giải Pháp Học Đường và hệ thống sơ đồ neuron tri thức**

| Thông tin | Giá trị |
|---|---|
| Phiên bản | 1.0 – Dự thảo |
| Ngày lập | 19/11/2026 |
| Trạng thái | Tài liệu đề xuất – cần trao đổi và phê duyệt trước khi triển khai |

> **Định hướng cốt lõi**  
> Xây dựng môi trường học tập Ngữ văn toàn diện cho học sinh lớp 6–9; kết nối học liệu, mạng lưới tri thức, kỹ năng lập luận và hoạt động giải quyết vấn đề thực tiễn. Hộp Giải Pháp là mô-đun trọng tâm phục vụ sản phẩm dự thi.

## MỤC LỤC
- 01. Tổng quan sản phẩm
- 02. Kiến trúc tổng thể và cấu trúc chức năng
- 03. Đặc tả chi tiết các phân hệ
- 04. Vai trò và phân quyền
- 05. Các luồng nghiệp vụ chính
- 06. Mô hình dữ liệu nghiệp vụ
- 07. Quy tắc nghiệp vụ
- 08. Yêu cầu phi chức năng
- 09. Khu vực quản lý dành cho giáo viên
- 10. Danh sách màn hình dự kiến
- 11. Phạm vi triển khai và ưu tiên
- 12. Tiêu chí nghiệm thu sản phẩm
- 13. Chỉ số đánh giá hiệu quả
- 14. Các nguyên tắc thiết kế cần giữ
- 15. Kết luận định hướng sản phẩm

> **Phạm vi tài liệu**  
> Đây là bản đặc tả yêu cầu ở mức sản phẩm và nghiệp vụ (PRD), chưa phải thiết kế kỹ thuật cuối cùng. Cấu trúc cơ sở dữ liệu vật lý, công nghệ, kiến trúc triển khai, ngân sách và kế hoạch nhân sự cần được xác định ở bước tiếp theo.

# 01. TỔNG QUAN SẢN PHẨM

## 1.1. Giới thiệu

Xây dựng một nền tảng học tập Ngữ văn trực tuyến dành cho học sinh từ lớp 6 đến lớp 9, cung cấp không gian học tập, tra cứu tài liệu, rèn luyện kỹ năng đọc - viết - lập luận, khám phá kiến thức bằng sơ đồ neuron và vận dụng kiến thức Ngữ văn vào giải quyết các vấn đề thực tiễn.

Sản phẩm gồm hai định hướng chính:

- Nền tảng học tập Ngữ văn: cung cấp hệ thống học liệu, giáo án, kiến thức, kỹ năng và hoạt động học tập theo chương trình THCS.

- Hộp Giải Pháp Học Đường: mô-đun giáo dục trọng tâm, tạo môi trường để học sinh nhận diện vấn đề thực tế, phân tích, trao đổi quan điểm, phản biện, đề xuất giải pháp và theo dõi kết quả thực hiện.

Bên cạnh đó, hệ thống sơ đồ neuron cho phép giáo viên tổ chức kiến thức theo mạng lưới liên kết thay vì chỉ trình bày theo cấu trúc phân cấp tuyến tính.

## 1.2. Mục tiêu sản phẩm

- Số hóa và tổ chức nguồn học liệu Ngữ văn phục vụ học sinh THCS.

- Hỗ trợ giáo viên xây dựng, lưu trữ và chia sẻ tài liệu, giáo án và hoạt động học tập.

- Giúp học sinh phát triển năng lực đọc hiểu, cảm thụ văn học, viết và lập luận.

- Phát triển năng lực nghị luận xã hội thông qua tình huống và vấn đề thực tế.

- Hình thành môi trường tương tác học tập, trao đổi quan điểm và phản biện tích cực.

- Hỗ trợ học sinh kết nối kiến thức với đời sống, từ nhận thức đến hành động.

- Ứng dụng sơ đồ neuron để trực quan hóa và kết nối các đơn vị kiến thức Ngữ văn.

## 1.3. Đối tượng sử dụng

| ĐỐI TƯỢNG | NHU CẦU CHÍNH |
| --- | --- |
| Học sinh lớp 6 | Học tập, khám phá kiến thức và rèn luyện kỹ năng nền tảng. |
| Học sinh lớp 7 | Củng cố kiến thức, phát triển khả năng đọc hiểu và diễn đạt. |
| Học sinh lớp 8 | Phát triển tư duy phân tích, lập luận và nghị luận. |
| Học sinh lớp 9 | Rèn luyện kỹ năng tổng hợp, phản biện và vận dụng kiến thức. |
| Giáo viên | Quản lý học liệu, xây dựng bài học, tạo sơ đồ neuron, tổ chức hoạt động và quản lý hệ thống. |

## 1.4. Định vị sản phẩm

> **ĐỊNH VỊ**  
> Đây không đơn thuần là thư viện tài liệu trực tuyến. Sản phẩm là môi trường học tập kết hợp tri thức, rèn luyện kỹ năng Ngữ văn và vận dụng tri thức để giải quyết vấn đề thực tế.

Giá trị cốt lõi: học sinh không chỉ học cách hiểu và viết một văn bản mà còn học cách quan sát cuộc sống, hình thành quan điểm, lập luận có căn cứ và đề xuất những thay đổi tích cực.

# 02. KIẾN TRÚC TỔNG THỂ VÀ CẤU TRÚC CHỨC NĂNG

## 2.1. Cấu trúc website

| PHÂN HỆ | CHỨC NĂNG CHÍNH | ĐỐI TƯỢNG |
| --- | --- | --- |
| Trang chủ | Giới thiệu, định hướng, điều hướng và hiển thị nội dung nổi bật. | Học sinh, giáo viên |
| Học Văn | Hệ thống kiến thức, văn bản và học liệu. | Học sinh, giáo viên |
| Sơ đồ neuron | Biểu diễn và khám phá mạng lưới kiến thức. | Học sinh, giáo viên |
| Xưởng kỹ năng | Rèn luyện đọc, viết, lập luận và phản biện. | Học sinh |
| Hộp Giải Pháp | Nhận diện và giải quyết vấn đề thực tế. | Học sinh, giáo viên |
| Sân chơi | Trò chơi, thử thách, cuộc thi và hoạt động STEAM. | Học sinh |
| Góc giáo viên và quản lý hệ thống | Quản lý học liệu, tài khoản, lớp học, nội dung, kiểm duyệt và cấu hình. | Giáo viên |

## 2.2. Cấu trúc menu đề xuất

- Trang chủ

- Học Văn

- Xưởng kỹ năng

- Hộp Giải Pháp

- Sân chơi

- Góc giáo viên

Sơ đồ neuron được tích hợp trong Học Văn, đồng thời có thể truy cập qua các bài học và chủ đề liên quan. Thư viện học liệu có thể tích hợp trong Học Văn, kèm chức năng tìm kiếm độc lập.

## 2.3. Mối quan hệ giữa các phân hệ

Các phân hệ cần hoạt động liên thông. Ví dụ, khi tham gia chủ đề nghị luận xã hội về văn hóa ứng xử trên mạng xã hội, học sinh có thể đọc tài liệu trong Học Văn, khám phá sơ đồ neuron, luyện kỹ năng lập luận trong Xưởng kỹ năng, tham gia Hộp Giải Pháp và cập nhật kết quả hoạt động thực tế.

# 03. ĐẶC TẢ CHI TIẾT CÁC PHÂN HỆ

## 3.1. Trang chủ

Mục tiêu: là điểm truy cập trung tâm, giúp người dùng hiểu mục tiêu website và nhanh chóng tiếp cận các chức năng.

- Hero Section: tên nền tảng, thông điệp giáo dục, mô tả ngắn, hình ảnh minh họa, nút truy cập Học Văn và Hộp Giải Pháp.

- Giới thiệu nền tảng: mục tiêu, đối tượng, giá trị giáo dục và cách sử dụng.

- Học tập nổi bật: bài học mới, chủ đề được quan tâm, tài liệu mới và sơ đồ neuron nổi bật.

- Hộp Giải Pháp nổi bật: nhận diện riêng, thông điệp, thống kê vấn đề/giải pháp và nút “Mở Hộp - Gửi Giải Pháp”.

- Sân chơi: cuộc thi đang diễn ra, thử thách và hoạt động tương tác.

- Góc giáo viên: giới thiệu kho tài liệu, bài giảng mới và lối truy cập khu vực giáo viên.

## 3.2. Học Văn

Mục tiêu: xây dựng thư viện học tập Ngữ văn có tổ chức, thuận tiện cho tra cứu và học tập theo từng khối lớp.

### Danh mục kiến thức

| NHÓM | NỘI DUNG |
| --- | --- |
| Đọc hiểu văn bản | Truyện, thơ, văn bản thông tin và các kiểu văn bản khác. |
| Tiếng Việt | Từ vựng, ngữ pháp, biện pháp tu từ và kiến thức tiếng Việt. |
| Viết | Viết văn bản tự sự, biểu cảm, thuyết minh và nghị luận. |
| Nghị luận xã hội | Nghị luận về một vấn đề đời sống. |
| Nghị luận văn học | Nghị luận về tác phẩm, nhân vật, đoạn thơ và các khía cạnh văn học. |
| Kiến thức văn học | Tác giả, tác phẩm, thể loại và kiến thức liên quan. |

Danh mục cần có khả năng mở rộng và điều chỉnh theo chương trình, bộ sách giáo khoa nhà trường sử dụng.

### Kho học liệu

Giáo viên có thể đăng tải giáo án, bài giảng, tài liệu Word, PDF, bài trình chiếu, hình ảnh minh họa, phiếu học tập, đề kiểm tra và bài tập.

| THUỘC TÍNH | MÔ TẢ |
| --- | --- |
| Tên tài liệu | Tên hiển thị. |
| Mô tả | Giới thiệu nội dung. |
| Khối lớp / Chủ đề | Phạm vi lớp và chủ đề liên quan. |
| Loại tài liệu | Giáo án, bài giảng, bài tập... |
| Người đăng / Ngày đăng | Thông tin tác giả và thời điểm đăng tải. |
| Tệp đính kèm | Tệp tài liệu được lưu trữ. |
| Trạng thái | Bản nháp, đã xuất bản hoặc lưu trữ. |
| Phạm vi truy cập | Công khai, học sinh đăng nhập hoặc chỉ giáo viên. |

### Tìm kiếm và trang chi tiết bài học

- Tìm kiếm theo từ khóa, khối lớp, chủ đề, thể loại văn bản, loại tài liệu, người đăng và thời gian đăng tải.

- Trang bài học gồm tiêu đề, mục tiêu, nội dung kiến thức, văn bản/tài liệu, hình ảnh, sơ đồ neuron liên quan, bài tập vận dụng, tài liệu tải xuống và bài học liên quan.

## 3.3. Sơ đồ neuron tri thức



Khác với sơ đồ cây thông thường, một nút tri thức có thể kết nối với nhiều nút khác nhau, không bị giới hạn trong cấu trúc cha - con.

### Cấu trúc sơ đồ

- Nút tri thức (Node): khái niệm, luận điểm, luận cứ, dẫn chứng, tác giả, tác phẩm, nhân vật, chủ đề hoặc kỹ năng. Mỗi nút có tên, nội dung giải thích, ví dụ, hình ảnh/tài liệu đính kèm và liên kết bài học.

- Mối liên hệ (Edge): quan hệ giữa các nút, có thể là liên quan, nguyên nhân, kết quả, biểu hiện, bổ sung, đối lập, dẫn chứng cho hoặc vận dụng vào.

### Chức năng đối với học sinh

- Xem sơ đồ; phóng to, thu nhỏ và di chuyển trong không gian.

- Chọn nút để xem nội dung chi tiết mà không phải rời sơ đồ.

- Tìm kiếm nút tri thức; lọc theo nhóm kiến thức.

- Xem các nút liên quan và truy cập bài học/tài liệu được liên kết.

### Chức năng đối với giáo viên

- Tạo sơ đồ mới; đặt tên, mô tả, lớp và chủ đề.

- Thêm, sửa, xóa nút tri thức và nhập thông tin cho từng nút.

- Tạo liên kết, xác định loại quan hệ và thay đổi vị trí nút.

- Tổ chức màu sắc, nhóm kiến thức và xem trước sơ đồ.

- Lưu bản nháp, xuất bản, cập nhật và tái sử dụng sơ đồ.

### Nguyên tắc hiển thị và liên kết

- Không ép buộc kiến thức vào cấu trúc phân cấp.

- Hạn chế đường nối chồng chéo; mỗi kết nối phải có ý nghĩa.

- Phân biệt trực quan các nhóm nút; hỗ trợ sơ đồ mở rộng.

- Có chế độ danh sách thay thế để tăng khả năng tiếp cận.

- Một sơ đồ có thể gắn vào bài học, chủ đề, văn bản, chuyên đề nghị luận hoặc hoạt động học tập.

## 3.4. Xưởng kỹ năng

Mục tiêu: rèn luyện kỹ năng thực hành môn Ngữ văn, đặc biệt là đọc, viết, lập luận và phản biện.

| NHÓM KỸ NĂNG | NỘI DUNG |
| --- | --- |
| Kỹ năng đọc | Đọc hiểu, xác định thông tin, phân tích văn bản. |
| Kỹ năng viết | Tổ chức đoạn văn, bài văn và diễn đạt. |
| Kỹ năng lập luận | Xác định vấn đề, luận điểm và luận cứ. |
| Kỹ năng dẫn chứng | Tìm kiếm, chọn lọc và sử dụng dẫn chứng. |
| Kỹ năng phản biện | Nhận diện ý kiến trái chiều, phản hồi có căn cứ. |
| Kỹ năng nghị luận xã hội | Phân tích vấn đề, nguyên nhân, hậu quả và giải pháp. |

### Hệ thống bài tập

Mỗi bài tập gồm tên, mục tiêu, hướng dẫn, yêu cầu, tài liệu liên quan, thời gian tùy chọn, tiêu chí đánh giá và đáp án/hướng dẫn tham khảo do giáo viên cung cấp.

### Công cụ hỗ trợ viết nghị luận xã hội

1. Nhận diện vấn đề nghị luận.

2. Giải thích vấn đề.

3. Phân tích biểu hiện.

4. Phân tích nguyên nhân.

5. Đánh giá hậu quả hoặc ý nghĩa.

6. Đưa ra dẫn chứng.

7. Xem xét góc nhìn trái chiều.

8. Đề xuất giải pháp.

9. Rút ra bài học nhận thức và hành động.

Đây là khung hỗ trợ tư duy, không phải công thức cứng áp dụng cho mọi đề bài.

### Nộp và đánh giá bài làm

- Học sinh nhập nội dung trực tiếp, lưu bản nháp, gửi bài, xem nhận xét và chỉnh sửa/nộp lại.

- Giáo viên giao bài, xem bài nộp, nhận xét theo tiêu chí, đánh giá bằng điểm hoặc mức độ hoàn thành, yêu cầu bổ sung và lưu bài tiêu biểu.

## 3.5. Hộp Giải Pháp Học Đường

### 3.5.1. Định vị

> **THÔNG ĐIỆP**  
> Mỗi vấn đề được lắng nghe - Mỗi ý tưởng có cơ hội thay đổi.

Hộp Giải Pháp là mô-đun giáo dục trọng tâm, giúp học sinh vận dụng năng lực Ngữ văn, tư duy phản biện và khả năng giải quyết vấn đề vào tình huống thực tế. Chủ đề có thể do học sinh tự phát hiện, gửi lên hoặc do giáo viên khởi tạo để học sinh cùng tham gia.

### 3.5.2. Năm chuyên mục

| CHUYÊN MỤC | MỤC TIÊU VÀ CHỨC NĂNG |
| --- | --- |
| 1. Vấn đề cần lắng nghe | Tiếp nhận vấn đề. Học sinh gửi tiêu đề, mô tả tình huống, lĩnh vực, bối cảnh, nguyên nhân sơ bộ, mức độ ảnh hưởng và tệp đính kèm nếu phù hợp. Có trạng thái xử lý và phạm vi hiển thị. |
| 2. Góc nhìn đa chiều | Phân tích vấn đề từ nhiều phía. Hỗ trợ bình luận, trả lời, nêu quan điểm, bổ sung dẫn chứng và phản biện. |
| 3. Ý tưởng giải pháp | Đề xuất cách giải quyết gồm tên, mô tả, vấn đề cần giải quyết, đối tượng thực hiện, bước triển khai, nguồn lực, tính khả thi, kết quả kỳ vọng và rủi ro. |
| 4. Giải pháp được quan tâm | Tập hợp ý tưởng có giá trị; hiển thị bình chọn, mức độ quan tâm, đánh giá của giáo viên và trạng thái triển khai. |
| 5. Nhật ký thay đổi | Theo dõi kế hoạch, hoạt động, minh chứng, tiến độ, khó khăn, kết quả và bài học sau thực hiện. |

### Ví dụ nội dung vấn đề

- Học sinh sử dụng mạng xã hội thiếu kiểm soát.

- Tình trạng xả rác trong trường học.

- Văn hóa ứng xử giữa học sinh.

- Áp lực học tập.

- Thói quen đọc sách của học sinh THCS.

### 3.5.3. Quy trình bốn bước

| GIAI ĐOẠN | HOẠT ĐỘNG | SẢN PHẨM ĐẦU RA |
| --- | --- | --- |
| 01. Nhận diện vấn đề | Mô tả bối cảnh, biểu hiện và đối tượng chịu ảnh hưởng. | Phiếu nhận diện vấn đề. |
| 02. Phân tích và thấu hiểu | Phân tích nguyên nhân, hậu quả, thu thập dẫn chứng và lắng nghe các góc nhìn. | Bản phân tích vấn đề. |
| 03. Phản biện và đề xuất | Trình bày quan điểm, phản biện, xây dựng và đánh giá giải pháp. | Bộ giải pháp có lập luận và căn cứ. |
| 04. Hành động và lan tỏa | Lập kế hoạch, phân công, triển khai, ghi nhận và tổng kết. | Nhật ký hành động và báo cáo kết quả. |

### 3.5.4. Cơ chế tương tác

Học sinh có thể gửi vấn đề, thảo luận, bình luận, trả lời, đồng tình/không đồng tình, bổ sung dẫn chứng, góp ý, bình chọn và theo dõi chủ đề. Giáo viên có thể kiểm duyệt, phân loại, ghim nội dung, điều phối thảo luận, nhận xét, đánh giá giải pháp, chọn giải pháp triển khai và theo dõi nhật ký hành động.

### 3.5.5. Phân loại chủ đề

Đề xuất các lĩnh vực: văn hóa ứng xử; môi trường học đường; học tập và phương pháp học; sức khỏe tinh thần và đời sống học sinh; công nghệ và mạng xã hội; văn hóa đọc; kỹ năng sống; trách nhiệm với cộng đồng. Danh mục có thể được bổ sung và điều chỉnh.

### 3.5.6. Kiểm duyệt và an toàn học sinh
Giáo viên chịu trách nhiệm kiểm duyệt nội dung và xử lý báo cáo; không có vai trò Kiểm duyệt viên riêng.
- Nội dung học sinh gửi phải được kiểm duyệt trước khi công khai.

- Có chức năng báo cáo nội dung không phù hợp; không cho phép xúc phạm, công kích cá nhân hoặc tiết lộ thông tin riêng tư.

- Cho phép gửi vấn đề riêng tư đến giáo viên phụ trách.

- Nội dung liên quan đến bạo lực, bắt nạt, xâm hại hoặc nguy cơ mất an toàn phải chuyển theo quy trình bảo vệ học sinh của nhà trường; không đưa ra thảo luận công khai hoặc bình chọn như chủ đề thông thường.

- Không xây dựng nhắn tin riêng tự do giữa học sinh và người lạ trong phiên bản đầu.

## 3.6. Sân chơi

Mục tiêu: tạo môi trường học tập tích cực, giúp học sinh củng cố kiến thức thông qua hoạt động tương tác.

- Trò chơi Ngữ văn: trắc nghiệm, ghép cặp, nối cột, sắp xếp trình tự, nhận diện biện pháp tu từ, đoán tác phẩm/nhân vật và tìm lỗi lập luận.

- Thử thách: viết đoạn văn, phân tích tình huống, nêu quan điểm, tìm dẫn chứng và phản biện nhận định.

- Cuộc thi: giáo viên tạo tên, mô tả, thời gian, đối tượng, thể lệ, nhiệm vụ, hạn nộp và tiêu chí đánh giá.

- Dự án STEAM: giới thiệu hoạt động liên môn về đọc, viết, văn hóa, nghệ thuật và giải quyết vấn đề.

Giai đoạn đầu nên ưu tiên trò chơi Ngữ văn và thử thách; các hoạt động khác được mở rộng sau.

## 3.7. Góc giáo viên

Mục tiêu: cung cấp không gian làm việc dành riêng cho giáo viên để lưu trữ, tổ chức và chia sẻ học liệu.

| NHÓM CHỨC NĂNG | THAO TÁC |
| --- | --- |
| Quản lý giáo án | Tạo, chỉnh sửa, lưu nháp, tải tệp, phân loại theo lớp/bài, xuất bản hoặc lưu trữ. |
| Quản lý học liệu | Đăng tài liệu, chỉnh sửa thông tin, gắn vào bài học, quản lý quyền truy cập và theo dõi. |
| Quản lý sơ đồ neuron | Tạo, chỉnh sửa nút/kết nối, gắn tài liệu, xuất bản và tái sử dụng. |
| Quản lý hoạt động dạy học | Tạo bài tập, giao nhiệm vụ, tạo chủ đề nghị luận/Hộp Giải Pháp, quản lý bài nộp và đánh giá. |
| Theo dõi học sinh | Xem danh sách, hoạt động học tập, bài đã nộp, tiến độ và nội dung cần phản hồi. |

# 04. VAI TRÒ VÀ PHÂN QUYỀN

## 4.1. Hai vai trò duy nhất
Hệ thống chỉ có **02 vai trò tài khoản**: **Giáo viên** và **Học sinh**. Mỗi tài khoản được gán đúng một vai trò. Các chức năng quản trị và kiểm duyệt là nhóm chức năng thuộc vai trò Giáo viên, không phải vai trò độc lập.
| VAI TRÒ | MÔ TẢ |
| --- | --- |
| Học sinh | Người học; truy cập học liệu, làm bài tập, gửi vấn đề, thảo luận, phản biện, đề xuất và theo dõi giải pháp. |
| Giáo viên | Quản lý học liệu, bài học, sơ đồ neuron, hoạt động học tập, tài khoản, lớp học, kiểm duyệt Hộp Giải Pháp và cấu hình hệ thống. |

## 4.2. Ma trận phân quyền
Bảng dưới đây mô tả quyền mặc định của hai vai trò trong hệ thống.
| CHỨC NĂNG | HỌC SINH | GIÁO VIÊN |
| --- | --- | --- |
| Xem trang chủ và nội dung công khai | ✓ | ✓ |
| Xem tài liệu được cấp quyền | ✓ | ✓ |
| Nộp bài tập | ✓ | — |
| Bình luận Hộp Giải Pháp | ✓ | ✓ |
| Gửi vấn đề | ✓ | — |
| Tạo chủ đề Hộp Giải Pháp | — | ✓ |
| Tạo và chỉnh sửa sơ đồ neuron | — | ✓ |
| Đăng giáo án và học liệu | — | ✓ |
| Kiểm duyệt bài gửi và bình luận | — | ✓ |
| Đánh giá giải pháp | — | ✓ |
| Quản lý tài khoản và lớp học | — | ✓ |
| Quản lý nội dung và danh mục | — | ✓ |
| Xem nhật ký hoạt động và cấu hình hệ thống | — | ✓ |



## 4.3. Quản lý tài khoản
Thông tin tài khoản gồm họ tên, tên đăng nhập, email, vai trò (Giáo viên hoặc Học sinh), khối lớp và lớp học (đối với học sinh), trạng thái và thời điểm tạo. Giáo viên có thể tạo, chỉnh sửa, khóa/mở khóa, đặt lại mật khẩu, gán một trong hai vai trò và gán lớp cho học sinh.



# 05. CÁC LUỒNG NGHIỆP VỤ CHÍNH

## 5.1. Học sinh học tập

1. Học sinh đăng nhập.

2. Chọn khối lớp.

3. Truy cập Học Văn và chọn chủ đề/bài học.

4. Đọc nội dung và khám phá sơ đồ neuron liên quan.

5. Thực hiện bài tập.

6. Gửi bài và nhận nhận xét.

7. Xem lại kết quả và tài liệu liên quan.

## 5.2. Giáo viên đăng tài liệu

1. Giáo viên đăng nhập và truy cập Góc giáo viên.

2. Chọn Quản lý học liệu, tải tệp lên.

3. Nhập tiêu đề, mô tả, lớp, chủ đề và loại tài liệu.

4. Thiết lập quyền truy cập.

5. Lưu bản nháp hoặc xuất bản.

6. Tài liệu xuất hiện trong Học Văn theo phạm vi được cấp.

## 5.3. Giáo viên tạo sơ đồ neuron

1. Truy cập Quản lý sơ đồ neuron và tạo sơ đồ mới.

2. Chọn chủ đề, khối lớp; thêm các nút kiến thức.

3. Nhập thông tin cho từng nút.

4. Tạo kết nối và xác định ý nghĩa quan hệ.

5. Tổ chức giao diện; xem trước.

6. Lưu, xuất bản và gắn sơ đồ vào bài học.

7. Học sinh khám phá sơ đồ nhưng không chỉnh sửa cấu trúc gốc.

## 5.4. Học sinh tự gửi vấn đề

1. Đăng nhập, truy cập Hộp Giải Pháp và chọn Vấn đề cần lắng nghe.

2. Chọn Gửi vấn đề; nhập tiêu đề, mô tả, lĩnh vực và thông tin phù hợp.

3. Gửi nội dung; hệ thống tạo bài ở trạng thái chờ duyệt.

4. Giáo viên xem xét nội dung.

5. Nếu hợp lệ, bài được công khai; học sinh khác có thể thảo luận.

6. Nếu cần chỉnh sửa, học sinh nhận thông báo và cập nhật bài gửi.

## 5.5. Giáo viên tạo chủ đề nghị luận

1. Giáo viên vào Hộp Giải Pháp và chọn Tạo chủ đề.

2. Nhập tên, mô tả vấn đề và câu hỏi định hướng.

3. Chọn lớp/nhóm, thời gian tham gia và yêu cầu sản phẩm.

4. Đính kèm tài liệu hoặc sơ đồ neuron nếu cần.

5. Xuất bản để học sinh tham gia theo hướng dẫn.

## 5.6. Thảo luận và phản biện

1. Học sinh truy cập chủ đề đã xuất bản và đọc mô tả vấn đề.

2. Đọc ý kiến hiện có; gửi quan điểm, đồng tình hoặc phản biện.

3. Bổ sung dẫn chứng và trả lời ý kiến khác.

4. Giáo viên điều phối, đánh giá chất lượng trao đổi.

5. Hệ thống lưu lịch sử thảo luận; nội dung vi phạm có thể bị ẩn/gỡ theo quyền kiểm duyệt.

## 5.7. Đề xuất giải pháp

1. Học sinh mở chủ đề và chọn Đề xuất giải pháp.

2. Nhập tên, mô tả, cách thực hiện, người tham gia và nguồn lực.

3. Nêu tính khả thi và kết quả kỳ vọng.

4. Gửi đề xuất để giáo viên và học sinh khác xem xét, góp ý, bình chọn.

5. Giáo viên tổng hợp và lựa chọn giải pháp phù hợp để triển khai.

## 5.8. Triển khai và theo dõi giải pháp

1. Giáo viên hoặc nhóm học sinh đăng ký triển khai.

2. Tạo kế hoạch, xác định nhiệm vụ, người phụ trách và mốc thời gian.

3. Cập nhật tiến độ, minh chứng và khó khăn.

4. Đánh giá kết quả, tổng kết và chia sẻ kết quả phù hợp.

# 06. MÔ HÌNH DỮ LIỆU NGHIỆP VỤ

Đây là mô hình thực thể ở mức khái niệm, làm cơ sở thiết kế cơ sở dữ liệu ở bước kỹ thuật. Tên thực thể là tên gợi ý, có thể điều chỉnh khi thiết kế chi tiết.

## 6.1. Nhóm người dùng

| THỰC THỂ | CHỨC NĂNG |
| --- | --- |
| Users | Thông tin tài khoản; mỗi tài khoản được gán đúng một vai trò. |
| Roles | Danh mục cố định gồm đúng hai vai trò: Giáo viên và Học sinh. |
| Permissions | Danh mục quyền được ánh xạ vào hai vai trò đã xác định. |
| Classes | Thông tin lớp học. |
| Enrollments | Quan hệ giữa học sinh và lớp học. |

## 6.2. Nhóm học liệu

| THỰC THỂ | CHỨC NĂNG |
| --- | --- |
| Subjects | Môn học |
| Grades | Khối lớp |
| Topics | Chủ đề kiến thức |
| Lessons | Bài học |
| Resources | Tài nguyên học tập |
| Resource_Files | Tệp đính kèm |
| Assignments | Bài tập |
| Submissions | Bài nộp |
| Feedback | Nhận xét giáo viên |

## 6.3. Nhóm sơ đồ neuron

| THỰC THỂ | CHỨC NĂNG |
| --- | --- |
| Knowledge_Maps | Thông tin sơ đồ |
| Knowledge_Nodes | Các nút kiến thức |
| Knowledge_Edges | Các mối liên hệ |
| Node_Resources | Tài liệu gắn với nút |
| Map_Revisions | Lịch sử chỉnh sửa sơ đồ |

## 6.4. Nhóm Hộp Giải Pháp

| THỰC THỂ | CHỨC NĂNG |
| --- | --- |
| Solution_Issues | Vấn đề được gửi hoặc khởi tạo |
| Issue_Categories | Danh mục vấn đề |
| Discussion_Posts | Bài thảo luận |
| Discussion_Comments | Bình luận và phản hồi |
| Solution_Ideas | Đề xuất giải pháp |
| Solution_Votes | Bình chọn |
| Solution_Reviews | Đánh giá của giáo viên |
| Action_Projects | Dự án triển khai |
| Action_Tasks | Nhiệm vụ thực hiện |
| Progress_Journals | Nhật ký thay đổi |
| Moderation_Logs | Lịch sử kiểm duyệt |

## 6.5. Nhóm quản trị và vận hành

| THỰC THỂ | CHỨC NĂNG |
| --- | --- |
| Notifications | Thông báo |
| Reports | Báo cáo nội dung |
| Audit_Logs | Lịch sử thao tác |
| System_Settings | Cấu hình hệ thống |
| Media_Files | Quản lý tệp và hình ảnh |

> **NGUYÊN TẮC DỮ LIỆU**  
> Các dữ liệu liên quan cần có khóa liên kết rõ ràng, có khả năng truy vết người tạo, thời điểm tạo và lịch sử cập nhật. Một vấn đề có thể có nhiều giải pháp; một giải pháp có thể có nhiều góp ý và có thể được chọn để triển khai thành dự án hành động.

# 07. QUY TẮC NGHIỆP VỤ

## 7.1. Học liệu

- Chỉ người được cấp quyền mới có thể đăng học liệu.

- Tài liệu có thể lưu ở chế độ nháp.

- Tài liệu cần có khối lớp hoặc phạm vi áp dụng.

- Không cho phép truy cập tài liệu riêng tư chỉ bằng cách biết đường dẫn tệp.

- Cần hỗ trợ cập nhật và lưu trữ phiên bản.

## 7.2. Sơ đồ neuron

- Giáo viên là người tạo và chỉnh sửa sơ đồ gốc.

- Một sơ đồ có thể chứa nhiều nút và nhiều kết nối; một nút có thể kết nối với nhiều nút khác.

- Không bắt buộc có một nút gốc duy nhất.

- Chỉ sơ đồ đã xuất bản mới hiển thị cho học sinh.

- Cập nhật sơ đồ phải bảo đảm liên kết từ bài học không bị hỏng.

## 7.3. Hộp Giải Pháp

- Bài gửi của học sinh mặc định ở trạng thái chờ duyệt.

- Chỉ bài đã duyệt mới xuất hiện trong không gian công khai.

- Mỗi giải pháp phải thuộc một vấn đề hoặc chủ đề.

- Mỗi người chỉ được bình chọn một lần cho cùng giải pháp theo chính sách cấu hình; có thể thay đổi/thu hồi khi chủ đề còn mở.

- Bình luận phải ghi nhận người tạo và thời điểm đăng.

- Giáo viên có quyền khóa thảo luận.

- Giải pháp được chọn triển khai cần có người phụ trách và kế hoạch hành động.

- Kết quả triển khai cần có nhật ký và minh chứng nếu phù hợp.

## 7.4. Thông báo

Thông báo được tạo khi bài gửi được duyệt/yêu cầu chỉnh sửa; có bình luận hoặc phản hồi mới; có giải pháp mới; giáo viên giao hoạt động; có nhận xét bài tập; trạng thái dự án thay đổi hoặc nhiệm vụ sắp đến hạn.

# 08. YÊU CẦU PHI CHỨC NĂNG

## 8.1. Giao diện và trải nghiệm

- Giao diện tiếng Việt, phù hợp học sinh THCS.

- Thiết kế hiện đại, thân thiện, dễ sử dụng và responsive trên máy tính, máy tính bảng, điện thoại.

- Thanh điều hướng rõ ràng; Hộp Giải Pháp có nhận diện riêng.

- Ưu tiên khả năng đọc và trình bày nội dung học tập.

- Đề xuất dùng Be Vietnam Pro hoặc phông chữ hỗ trợ tiếng Việt tương đương.

## 8.2. Hiệu năng

- Tối ưu dung lượng hình ảnh, tải nội dung theo nhu cầu và hạn chế tải lại toàn trang không cần thiết.

- Phân trang danh sách tài liệu và bài thảo luận.

- Không tải toàn bộ dữ liệu sơ đồ neuron cùng lúc khi quy mô lớn.

## 8.3. Bảo mật

- Phân quyền và kiểm tra quyền tại máy chủ, không chỉ ẩn nút trên giao diện.

- Bảo vệ thông tin tài khoản và kiểm tra quyền truy cập tệp.

- Có cơ chế chống spam và nội dung độc hại.

- Ghi nhật ký các thao tác quản trị quan trọng và sao lưu dữ liệu định kỳ.

## 8.4. An toàn học sinh

- Hạn chế hiển thị thông tin cá nhân không cần thiết; không công khai email hoặc số điện thoại học sinh.

- Có cơ chế báo cáo nội dung và quy trình xử lý vấn đề nhạy cảm.

- Có quy định cộng đồng rõ ràng và quyền ẩn/gỡ nội dung vi phạm.

- Chính sách lưu trữ dữ liệu và xử lý sự cố phải phù hợp quy định của nhà trường và pháp luật hiện hành.

## 8.5. Khả năng mở rộng

Hệ thống cần hỗ trợ bổ sung khối lớp, môn học, danh mục kiến thức, học liệu, sơ đồ neuron và hình thức hoạt động học tập mà không phải thiết kế lại toàn bộ nền tảng. Mô hình tài khoản vẫn duy trì đúng hai vai trò Giáo viên và Học sinh.

# 09. KHU VỰC QUẢN LÝ DÀNH CHO GIÁO VIÊN

## 9.1. Dashboard

Dashboard dành cho Giáo viên hiển thị tổng số học sinh, giáo viên, tài liệu, bài học, sơ đồ neuron, vấn đề trong Hộp Giải Pháp, bài gửi chờ duyệt, giải pháp đang triển khai và thống kê hoạt động.

## 9.2. Quản lý người dùng

Giáo viên xem danh sách tài khoản; tạo/cập nhật; khóa/mở khóa; đặt lại mật khẩu; gán một trong hai vai trò Giáo viên hoặc Học sinh; quản lý lớp học.

## 9.3. Quản lý nội dung

Bài học, tài liệu, sơ đồ neuron, chủ đề nghị luận, trò chơi và cuộc thi.

## 9.4. Quản lý Hộp Giải Pháp

Danh sách vấn đề; bài gửi chờ duyệt; bài bị báo cáo; danh sách giải pháp; bình luận; kết quả bình chọn; dự án triển khai và nhật ký thay đổi.

# 10. DANH SÁCH MÀN HÌNH DỰ KIẾN

## 10.1. Website công khai

| MÃ MÀN HÌNH | TÊN MÀN HÌNH |
| --- | --- |
| PUB-01 | Trang chủ |
| PUB-02 | Giới thiệu nền tảng |
| PUB-03 | Danh mục Học Văn |
| PUB-04 | Chi tiết bài học |
| PUB-05 | Chi tiết tài liệu |
| PUB-06 | Sơ đồ neuron |
| PUB-07 | Xưởng kỹ năng |
| PUB-08 | Hộp Giải Pháp |
| PUB-09 | Chi tiết vấn đề |
| PUB-10 | Góc nhìn đa chiều |
| PUB-11 | Danh sách giải pháp |
| PUB-12 | Chi tiết giải pháp |
| PUB-13 | Nhật ký thay đổi |
| PUB-14 | Sân chơi |
| PUB-15 | Chi tiết cuộc thi |

## 10.2. Khu vực học sinh

| MÃ MÀN HÌNH | TÊN MÀN HÌNH |
| --- | --- |
| STU-01 | Đăng nhập |
| STU-02 | Tổng quan học tập |
| STU-03 | Bài tập của tôi |
| STU-04 | Bài nộp của tôi |
| STU-05 | Vấn đề tôi đã gửi |
| STU-06 | Chủ đề đang tham gia |
| STU-07 | Giải pháp của tôi |
| STU-08 | Nhật ký hành động |
| STU-09 | Thông báo |
| STU-10 | Hồ sơ cá nhân |

## 10.3. Khu vực giáo viên
| MÃ MÀN HÌNH | TÊN MÀN HÌNH |
| --- | --- |
| TEA-01 | Tổng quan giáo viên |
| TEA-02 | Quản lý học liệu |
| TEA-03 | Tạo/chỉnh sửa bài học |
| TEA-04 | Quản lý giáo án |
| TEA-05 | Trình tạo sơ đồ neuron |
| TEA-06 | Quản lý bài tập |
| TEA-07 | Danh sách bài nộp |
| TEA-08 | Quản lý chủ đề Hộp Giải Pháp |
| TEA-09 | Kiểm duyệt nội dung |
| TEA-10 | Đánh giá giải pháp |
| TEA-11 | Theo dõi dự án |
| TEA-12 | Thống kê hoạt động |
| TEA-13 | Quản lý tài khoản học sinh và giáo viên |
| TEA-14 | Quản lý lớp học |
| TEA-15 | Quản lý nội dung và danh mục |
| TEA-16 | Quản lý báo cáo nội dung |
| TEA-17 | Nhật ký hoạt động hệ thống |
| TEA-18 | Cấu hình hệ thống |


# 11. PHẠM VI TRIỂN KHAI VÀ ƯU TIÊN

Không nên triển khai đồng thời mọi chức năng ở mức hoàn thiện. Đề xuất chia thành ba giai đoạn để sớm có phiên bản sử dụng được và kiểm chứng nghiệp vụ.

## Giai đoạn 1 - MVP: Nền tảng cốt lõi

Mục tiêu: có website thực sự sử dụng được.

- Trang chủ; đăng nhập và phân quyền; quản lý học liệu.

- Học Văn theo khối lớp và trang chi tiết bài học.

- Sơ đồ neuron tương tác và trình tạo dành cho giáo viên.

- Hộp Giải Pháp: học sinh gửi vấn đề, giáo viên tạo chủ đề, kiểm duyệt, thảo luận, phản biện, đề xuất giải pháp và bình chọn.

- Quản trị tài khoản và nội dung.

## Giai đoạn 2 - Hoàn thiện hoạt động giáo dục

- Xưởng kỹ năng; hệ thống bài tập và bài nộp.

- Nhận xét và đánh giá; nhật ký thay đổi; theo dõi dự án hành động.

- Thông báo; thống kê hoạt động; tìm kiếm nâng cao.

- Liên kết học liệu với sơ đồ neuron và Hộp Giải Pháp.

## Giai đoạn 3 - Mở rộng trải nghiệm

- Sân chơi và trò chơi tương tác; cuộc thi trực tuyến; dự án STEAM.

- Thư viện sơ đồ neuron nâng cao; báo cáo kết quả học tập.

- Tổng hợp và phân tích chất lượng thảo luận; mở rộng hình thức đánh giá.



# 12. TIÊU CHÍ NGHIỆM THU SẢN PHẨM

## 12.1. Học Văn

- Học sinh truy cập được nội dung theo đúng khối lớp.

- Tài liệu hiển thị đầy đủ thông tin.

- Giáo viên tải lên và quản lý được tài liệu.

- Quyền truy cập tài liệu được áp dụng chính xác.

## 12.2. Sơ đồ neuron

- Giáo viên tạo được sơ đồ.

- Có thể thêm, chỉnh sửa và xóa nút.

- Có thể tạo nhiều liên kết và xác định loại quan hệ.

- Sơ đồ hiển thị đúng trên trình duyệt.

- Học sinh khám phá và truy cập nội dung nút.

- Giáo viên cập nhật sơ đồ mà không làm hỏng liên kết bài học.

## 12.3. Hộp Giải Pháp

- Học sinh gửi được vấn đề; giáo viên tạo được chủ đề.

- Hệ thống kiểm soát trạng thái bài gửi; bài chờ duyệt không công khai.

- Học sinh thảo luận, trả lời bình luận và đề xuất giải pháp.

- Bình chọn tuân thủ quy tắc.

- Giáo viên đánh giá và lựa chọn giải pháp.

- Có thể theo dõi quá trình hành động.

- Có nhật ký kiểm duyệt và xử lý nội dung vi phạm.

## 12.4. Phân quyền và trải nghiệm

- Phân quyền đúng hai vai trò Giáo viên và Học sinh; không thể vượt quyền bằng URL hoặc API.

- Có thể khóa tài khoản và quản lý nội dung/dữ liệu.

- Có nhật ký thao tác quản trị quan trọng.

- Hoạt động trên máy tính và điện thoại; tiếng Việt hiển thị chính xác.

- Các thao tác chính rõ ràng; có trạng thái tải, thành công, lỗi và hướng dẫn cần thiết.

# 13. CHỈ SỐ ĐÁNH GIÁ HIỆU QUẢ

## 13.1. Mức độ sử dụng

Số học sinh tham gia; lượt truy cập bài học; lượt xem sơ đồ neuron; số tài liệu được sử dụng; số hoạt động học tập hoàn thành.

## 13.2. Năng lực Ngữ văn

Tỷ lệ hoàn thành bài tập; mức độ cải thiện kỹ năng viết; khả năng xây dựng luận điểm, sử dụng dẫn chứng và nhận diện/phản biện ý kiến trái chiều.

## 13.3. Hiệu quả Hộp Giải Pháp

Số vấn đề tiếp nhận và xử lý; số chủ đề được thảo luận; số giải pháp đề xuất; số giải pháp có người triển khai; số dự án hoàn thành và số giải pháp ghi nhận kết quả tích cực.

## 13.4. Giá trị giáo dục

Khả năng nhìn nhận vấn đề từ nhiều góc độ; trao đổi có lập luận; tôn trọng khác biệt; đề xuất giải pháp khả thi và chuyển từ nhận thức sang hành động.

# 14. CÁC NGUYÊN TẮC THIẾT KẾ CẦN GIỮ

1. Lấy hoạt động học tập làm trung tâm, không lấy số lượng chức năng làm mục tiêu.

2. Không biến Hộp Giải Pháp thành diễn đàn bình luận thông thường.

3. Mọi hoạt động trong Hộp Giải Pháp hướng đến tư duy, lập luận và giải quyết vấn đề.

4. Sơ đồ neuron phải thể hiện mối quan hệ kiến thức thực sự, không chỉ là sơ đồ trang trí.

5. Giáo viên là người tổ chức, định hướng và kiểm duyệt; học sinh là chủ thể tham gia và tạo sản phẩm học tập.

6. Học liệu được tổ chức có hệ thống, tìm kiếm được và liên kết với các hoạt động học tập.

7. Bảo đảm an toàn, quyền riêng tư và phù hợp đặc điểm lứa tuổi THCS.

8. Thiết kế nền tảng có khả năng mở rộng mà không làm phức tạp trải nghiệm hiện tại.

# 15. KẾT LUẬN ĐỊNH HƯỚNG SẢN PHẨM

Nền tảng học tập Ngữ văn THCS được định hướng là một môi trường giáo dục trực tuyến toàn diện, trong đó học sinh có thể tiếp cận kiến thức, khám phá mạng lưới tri thức, rèn luyện kỹ năng ngôn ngữ và vận dụng những điều đã học vào thực tiễn.

Điểm nhấn khác biệt của sản phẩm là sự kết hợp giữa:

| THÀNH PHẦN | VAI TRÒ |
| --- | --- |
| Học Văn | Xây dựng nền tảng tri thức. |
| Sơ đồ neuron | Kết nối và trực quan hóa tri thức. |
| Xưởng kỹ năng | Phát triển năng lực đọc, viết và lập luận. |
| Hộp Giải Pháp | Chuyển hóa tri thức thành tư duy và hành động. |

> **THÔNG ĐIỆP KẾT LUẬN**  
> Không chỉ giúp học sinh học tốt môn Ngữ văn, mà còn giúp các em biết suy nghĩ, biết lắng nghe, biết lập luận và biết hành động để tạo ra những thay đổi tích cực.


