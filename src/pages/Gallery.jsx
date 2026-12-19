function Gallery() {

  const images = [
    "https://images.unsplash.com/photo-1560066984-138dadb4c035",
    "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f",
    "https://images.unsplash.com/photo-1562322140-8baeececf3df",
    "https://images.unsplash.com/photo-1599351431202-1e0f0137899a",
    "https://images.unsplash.com/photo-1622286342621-4bd786c2447c",
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e"
  ];

  return (
    <div className="page">

      <section className="page-hero">

        <p className="section-title">
          OUR WORK
        </p>

        <h1>
          Salon <span>Gallery</span>
        </h1>

        <p>
          Explore our latest styles and looks
        </p>

      </section>

      <section className="gallery-page">

        <div className="gallery-grid">

          {images.map((image, index) => (

            <div className="gallery-item" key={index}>

              <img
                src={image}
                alt={`Salon style ${index + 1}`}
              />

            </div>

          ))}

        </div>

      </section>

    </div>
  );
}

export default Gallery;