
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import "../App.css";

function Home() {
    const navigate = useNavigate();

    // Background images
    const images = [
        "/csm.jpg",
        "/logo.jpeg",
        "/rs.jpg"
    ];

    const [index, setIndex] = useState(0);

    // Auto change background every 3 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            setIndex((prev) => (prev + 1) % images.length);
        }, 3000);

        return () => clearInterval(interval);
    }, []);

    // Advertisement images and advertiser links
    const banners = [
        {
            image: "/ad1.png",
            link: "https://wa.me/9923810761"
        },
        {
            image: "/ad2.png",
            link: "https://wa.me/919130588484"
        },
        {
            image: "/ad3.png",
            link: "https://wa.me/9923810761"
        }
    ];

    const [bannerIndex, setBannerIndex] = useState(0);

    // Auto change advertisement every 5 seconds
    useEffect(() => {
        const interval = setInterval(() => {
            setBannerIndex((prev) => (prev + 1) % banners.length);
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    const currentBanner = banners[bannerIndex];

    return (
        <div
            className="home-container"
            style={{
                backgroundImage: `url(${images[index]})`
            }}
        >

            {/* DARK OVERLAY */}
            <div className="home-overlay"></div>

            {/* CONTENT */}
            <div className="home-content">

                <h1 className="home-title">
                    BatBall VC App
                </h1>

                <p className="home-subtitle">
                    Join your local cricket tournaments
                </p>

                {/* NAVIGATION BUTTONS */}
                <div className="home-buttons">

                    <button
                        className="btn-primary"
                        onClick={() => navigate("/register-leagues")}
                    >
                        Register Player
                    </button>

                    <button
                        className="btn-secondary"
                        onClick={() => navigate("/view-leagues")}
                    >
                        View Leagues
                    </button>

                </div>

                {/* CLICKABLE ADVERTISEMENT CAROUSEL */}
                <div className="ad-carousel">

                    {currentBanner.link ? (
                        <a
                            href={currentBanner.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Visit advertiser"
                        >
                            <img
                                src={currentBanner.image}
                                alt="Advertisement"
                                className="ad-banner"
                            />
                        </a>
                    ) : (
                        <img
                            src={currentBanner.image}
                            alt="Advertisement"
                            className="ad-banner"
                        />
                    )}

                    {/* CAROUSEL DOTS */}
                    <div className="carousel-dots">

                        {banners.map((banner, i) => (
                            <span
                                key={i}
                                className={
                                    bannerIndex === i
                                        ? "dot active"
                                        : "dot"
                                }
                                onClick={() => setBannerIndex(i)}
                            />
                        ))}

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Home;
