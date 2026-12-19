export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-bold mb-8">Нууцлалын бодлого</h1>

      <div className="prose prose-gray max-w-none space-y-6 text-grey">
        <p className="text-sm text-muted-foreground">Сүүлд шинэчилсэн: 2025 оны 5-р сар</p>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">1. Танилцуулга</h2>
          <p>
            NeraV2 AI Studio ("бид", "манай") нь таны хувийн мэдээллийг хамгаалахыг эрхэмлэдэг.
            Энэхүү нууцлалын бодлого нь edunewera.mn вэбсайтад хэрхэн мэдээлэл цуглуулж, ашигладгийг тайлбарлана.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">2. Цуглуулдаг мэдээлэл</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Нэр, имэйл хаяг (бүртгэл үүсгэх үед)</li>
            <li>Google эсвэл Facebook-ээр нэвтрэх үед олон нийтийн профайлын мэдээлэл</li>
            <li>Хичээл үзсэн түүх, гүйцэтгэлийн мэдээлэл</li>
            <li>Төлбөрийн баталгаажуулалтын мэдээлэл (картын дугаар хадгалдаггүй)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">3. Мэдээлэл ашиглах зорилго</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Таны акаунтыг удирдах, баталгаажуулах</li>
            <li>Хичээлд нэвтрэх эрх олгох</li>
            <li>Платформын үйлчилгээг сайжруулах</li>
            <li>Мэдэгдэл болон чухал мэдээллийг илгээх</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">4. Мэдээлэл хуваалцах</h2>
          <p>
            Бид таны хувийн мэдээллийг гуравдагч этгээдэд зардаггүй, худалддаггүй.
            Зөвхөн үйлчилгээ үзүүлэхэд шаардлагатай (төлбөр боловсруулах, имэйл илгээх) тохиолдолд
            найдвартай үйлчилгээ нийлүүлэгчидтэй хуваалцдаг.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">5. Мэдээллийн аюулгүй байдал</h2>
          <p>
            Таны мэдээллийг SSL шифрлэлт болон нууц үгийн хашлагаар хамгаалдаг.
            Гуравдагч этгээдийн нэвтрэлтийг (Google, Facebook) тухайн компаниудын аюулгүй байдлын стандартын дагуу гүйцэтгэдэг.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">6. Таны эрх</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Өөрийн мэдээллийг харах, засах</li>
            <li>Акаунтаа устгахыг хүсэх</li>
            <li>Мэдэгдэл хүлээн авахаас татгалзах</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">7. Холбоо барих</h2>
          <p>
            Нууцлалтай холбоотой асуулт байвал:{" "}
            <a href="mailto:info@edunewera.mn" className="text-primary hover:underline">
              info@edunewera.mn
            </a>
          </p>
        </section>
      </div>
    </div>
  )
}
