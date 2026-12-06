
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Menu,
  X,
  Instagram,
  Maximize2,
  Upload,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import Hero3D from './components/Hero3D.jsx';

// AWS CONFIGURATION
const UPLOAD_URL_ENDPOINT =
  'https://gci3t7rpwc.execute-api.ap-south-1.amazonaws.com/upload-url';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_UPLOADS = 30;

const categories = [
  'All',
  'Nature',
  'Architecture',
  'Street',
  'Travel',
  'Your Uploads',
];

function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let value = 0;

    const interval = window.setInterval(() => {
      value = Math.min(value + Math.ceil(Math.random() * 13), 100);
      setProgress(value);

      if (value >= 100) {
        window.clearInterval(interval);
        window.setTimeout(onComplete, 350);
      }
    }, 85);

    return () => window.clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div
      className="preloader"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.75, ease: 'easeInOut' } }}
    >
      <div className="preloader-grain" />

      <motion.div
        className="preloader-mark"
        initial={{ opacity: 0, y: 22, letterSpacing: '0.45em' }}
        animate={{ opacity: 1, y: 0, letterSpacing: '0.22em' }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        PIXORA<span>.</span>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.7 }}
      >
        EVERY FRAME HOLDS A STORY
      </motion.p>

      <div className="preloader-track">
        <motion.span
          animate={{ width: `${progress}%` }}
          transition={{ ease: 'linear', duration: 0.12 }}
        />
      </div>

      <div className="preloader-meta">
        <span>PREPARING YOUR EXPERIENCE</span>
        <span>{String(progress).padStart(2, '0')}%</span>
      </div>
    </motion.div>
  );
}

function CustomCursor() {
  const cursorRef = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    const move = (event) => {
      if (cursorRef.current) {
        cursorRef.current.style.transform =
          `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      }
    };

    window.addEventListener('pointermove', move);
    document.body.classList.add('has-custom-cursor');

    return () => {
      window.removeEventListener('pointermove', move);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  return <div className="custom-cursor" ref={cursorRef} aria-hidden="true" />;
}

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [initialPhotos, setInitialPhotos] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [uploadedPhotos, setUploadedPhotos] = useState([]);
  const [uploadMessage, setUploadMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const heroRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load the photographs from public/photos.json.
  useEffect(() => {
    let cancelled = false;

    fetch(`${import.meta.env.BASE_URL}photos.json`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load photos.json (${response.status})`);
        }

        return response.json();
      })
      .then((photos) => {
        if (cancelled) return;

        const baseUrl = import.meta.env.BASE_URL || '/';

        const normalizedPhotos = photos.map((photo) => ({
          ...photo,
          image: `${baseUrl}${photo.image.replace(/^\/+/, '')}`,
          uploaded: false,
        }));

        setInitialPhotos(normalizedPhotos);
      })
      .catch((error) => {
        console.error('PIXORA gallery loading error:', error);

        if (!cancelled) {
          setUploadMessage(
            'Could not load the gallery. Check photos.json and image filenames.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroParallax = useTransform(scrollYProgress, [0, 1], [0, 110]);

  const heroContentParallax = useTransform(
    scrollYProgress,
    [0, 1],
    [0, -55]
  );

  const allPhotos = useMemo(
    () => [...initialPhotos, ...uploadedPhotos],
    [initialPhotos, uploadedPhotos]
  );

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'All') return allPhotos;

    if (activeCategory === 'Your Uploads') return uploadedPhotos;

    return allPhotos.filter(
      (photo) => photo.category === activeCategory
    );
  }, [activeCategory, allPhotos, uploadedPhotos]);

  const closePhoto = () => setSelectedPhoto(null);

  // Lightbox keyboard navigation.
  useEffect(() => {
    if (!selectedPhoto) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closePhoto();

      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const index = filteredPhotos.findIndex(
          (photo) => photo.id === selectedPhoto.id
        );

        if (index === -1 || filteredPhotos.length < 2) return;

        const direction = event.key === 'ArrowRight' ? 1 : -1;

        const nextIndex =
          (index + direction + filteredPhotos.length) %
          filteredPhotos.length;

        setSelectedPhoto(filteredPhotos[nextIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedPhoto, filteredPhotos]);

  // Responsive navigation.
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 650) setMenuOpen(false);
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // AWS S3 upload.
  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);

    // Reset the input so the same file can be selected again.
    event.target.value = '';

    if (!files.length) return;

    const imageFiles = files.filter((file) =>
      file.type.startsWith('image/')
    );

    if (!imageFiles.length) {
      setUploadMessage('Please choose valid image files.');
      return;
    }

    const oversizedFiles = imageFiles.filter(
      (file) => file.size > MAX_FILE_SIZE
    );

    const validFiles = imageFiles.filter(
      (file) => file.size <= MAX_FILE_SIZE
    );

    if (oversizedFiles.length) {
      setUploadMessage(
        `${oversizedFiles.length} file(s) exceeded the 10 MB limit and were skipped.`
      );
    }

    const remainingSlots = Math.max(
      0,
      MAX_UPLOADS - uploadedPhotos.length
    );

    const acceptedFiles = validFiles.slice(0, remainingSlots);

    if (!acceptedFiles.length) {
      if (remainingSlots === 0) {
        setUploadMessage(
          'Upload limit reached (30 images). Remove a preview to add another.'
        );
      }

      return;
    }

    setIsUploading(true);

    const successfulUploads = [];
    const failedUploads = [];

    try {
      for (let index = 0; index < acceptedFiles.length; index++) {
        const file = acceptedFiles[index];

        setUploadMessage(
          `Uploading ${index + 1}/${acceptedFiles.length}: ${file.name}`
        );

        try {
          // STEP 1: Request a presigned URL from AWS API Gateway.
          const urlResponse = await fetch(UPLOAD_URL_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fileName: file.name,
              contentType: file.type,
            }),
          });

          if (!urlResponse.ok) {
            throw new Error(
              `Could not generate upload URL (${urlResponse.status})`
            );
          }

          let responseData = await urlResponse.json();

          // Support Lambda proxy responses with JSON inside body.
          if (typeof responseData.body === 'string') {
            responseData = JSON.parse(responseData.body);
          } else if (
            responseData.body &&
            typeof responseData.body === 'object'
          ) {
            responseData = responseData.body;
          }

          const { uploadUrl, key } = responseData;

          if (!uploadUrl || !key) {
            throw new Error(
              'The server returned an invalid upload response.'
            );
          }

          // STEP 2: Upload directly to private AWS S3.
          const s3Response = await fetch(uploadUrl, {
            method: 'PUT',
            headers: {
              'Content-Type': file.type,
            },
            body: file,
          });

          if (!s3Response.ok) {
            throw new Error(
              `S3 upload failed (${s3Response.status})`
            );
          }

          // STEP 3: Create a temporary local preview.
          successfulUploads.push({
            id: `upload-${Date.now()}-${index}-${Math.random()
              .toString(36)
              .slice(2, 8)}`,
            title: file.name
              .replace(/\.[^.]+$/, '')
              .replace(/[-_]/g, ' '),
            category: 'Your Uploads',
            location: 'Uploaded to private AWS S3',
            image: URL.createObjectURL(file),
            s3Key: key,
            size: 'small',
            uploaded: true,
          });
        } catch (error) {
          console.error(`Upload failed for ${file.name}:`, error);
          failedUploads.push(file.name);
        }
      }

      if (successfulUploads.length) {
        setUploadedPhotos((current) => [
          ...current,
          ...successfulUploads,
        ]);

        setActiveCategory('Your Uploads');
      }

      if (failedUploads.length && successfulUploads.length) {
        setUploadMessage(
          `${successfulUploads.length} uploaded successfully. ${failedUploads.length} failed: ${failedUploads.join(', ')}`
        );
      } else if (failedUploads.length) {
        setUploadMessage(
          `Upload failed for: ${failedUploads.join(', ')}. Check API Gateway, Lambda and S3 configuration.`
        );
      } else {
        setUploadMessage(
          `${successfulUploads.length} image(s) uploaded successfully to AWS S3.`
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  // Remove a local preview.
  // This does NOT delete the object from S3.
  const removeUpload = (photoId) => {
    setUploadedPhotos((current) => {
      const photoToRemove = current.find(
        (photo) => photo.id === photoId
      );

      if (photoToRemove?.image?.startsWith('blob:')) {
        URL.revokeObjectURL(photoToRemove.image);
      }

      return current.filter((photo) => photo.id !== photoId);
    });

    if (selectedPhoto?.id === photoId) {
      setSelectedPhoto(null);
    }
  };

  // Lightbox navigation.
  const navigatePhoto = (direction) => {
    if (!selectedPhoto || filteredPhotos.length < 2) return;

    const index = filteredPhotos.findIndex(
      (photo) => photo.id === selectedPhoto.id
    );

    if (index === -1) return;

    const nextIndex =
      (index + direction + filteredPhotos.length) %
      filteredPhotos.length;

    setSelectedPhoto(filteredPhotos[nextIndex]);
  };

  const openUpload = () => {
    if (!isUploading) {
      fileInputRef.current?.click();
    }
  };

  // Clean up temporary image previews when the component unmounts.
  useEffect(() => {
    return () => {
      uploadedPhotos.forEach((photo) => {
        if (photo.image?.startsWith('blob:')) {
          URL.revokeObjectURL(photo.image);
        }
      });
    };
  }, [uploadedPhotos]);

  return (
    <div className="app">
      <AnimatePresence>
        {isLoading && (
          <Preloader onComplete={() => setIsLoading(false)} />
        )}
      </AnimatePresence>

      <CustomCursor />

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        disabled={isUploading}
        onChange={handleUpload}
        aria-label="Choose images to upload"
      />

      <header className="navbar">
        <a
          href="#home"
          className="logo"
          onClick={() => setMenuOpen(false)}
        >
          PIXORA<span>.</span>
        </a>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#gallery" onClick={() => setMenuOpen(false)}>Gallery</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-upload"
            onClick={openUpload}
            disabled={isUploading}
          >
            <Upload size={14} />
            {isUploading ? 'Uploading...' : 'Upload Images'}
          </button>

          <a href="#gallery" className="nav-cta">
            Explore Collection <ArrowUpRight size={15} />
          </a>
        </div>

        <button
          type="button"
          className="menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      <main>
        <section className="hero" id="home" ref={heroRef}>
          <motion.div
            className="hero-image"
            style={{ y: heroParallax }}
            initial={{ scale: 1.15 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2, ease: 'easeOut' }}
          />

          <div className="hero-overlay" />

          <Hero3D />

          <motion.div
            className="hero-content"
            style={{ y: heroContentParallax }}
          >
            <motion.div
              className="eyebrow"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.15 }}
            >
              <span /> THE ART OF SEEING DIFFERENTLY
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.3 }}
            >
              Every frame<br />holds a <em>story.</em>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5 }}
            >
              A curated collection of moments, places and perspectives.
              Discover the extraordinary in the ordinary.
            </motion.p>

            <motion.a
              href="#gallery"
              className="hero-button"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.7 }}
            >
              Discover the gallery <ArrowRight size={17} />
            </motion.a>
          </motion.div>

          <div className="hero-bottom">
            <span>01 — 08 / CURATED VISUAL STORIES</span>

            <a href="#gallery">
              SCROLL TO EXPLORE <ArrowDown size={14} />
            </a>
          </div>
        </section>

        <section className="gallery-section" id="gallery">
          <motion.div
            className="section-heading"
            initial={{ opacity: 0, y: 45 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.8 }}
          >
            <div>
              <span className="section-label">THE COLLECTION / 2026</span>
              <h2>Visual <em>stories.</em></h2>
            </div>

            <p>
              Different worlds. Different perspectives.<br />
              One place to experience them all.
            </p>
          </motion.div>

          <div className="gallery-toolbar">
            <div className="filter-bar">
              <div className="filters">
                {categories.map((category) => (
                  <button
                    type="button"
                    key={category}
                    className={
                      activeCategory === category
                        ? 'filter active'
                        : 'filter'
                    }
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}

                    {category === 'Your Uploads' &&
                      uploadedPhotos.length > 0 && (
                        <span className="filter-count">
                          {uploadedPhotos.length}
                        </span>
                      )}
                  </button>
                ))}
              </div>

              <span className="photo-count">
                {filteredPhotos.length
                  .toString()
                  .padStart(2, '0')} PHOTOGRAPHS
              </span>
            </div>

            <button
              type="button"
              className="upload-button"
              onClick={openUpload}
              disabled={isUploading}
            >
              <Upload size={16} />
              {isUploading ? 'UPLOADING...' : 'ADD YOUR PHOTOGRAPHS'}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {uploadMessage && (
              <motion.div
                className="upload-message"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="status"
              >
                <span>{uploadMessage}</span>

                <button
                  type="button"
                  onClick={() => setUploadMessage('')}
                  aria-label="Dismiss message"
                >
                  <X size={15} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div layout className="photo-grid">
            <AnimatePresence mode="popLayout">
              {filteredPhotos.map((photo, index) => (
                <motion.article
                  key={photo.id}
                  layout
                  className={`photo-card ${photo.size} ${
                    photo.uploaded ? 'uploaded-card' : ''
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${photo.title}`}
                  initial={{ opacity: 0, y: 55, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.05 }}
                  whileHover={{
                    rotateX: 2.5,
                    rotateY: -2.5,
                    scale: 1.015,
                    z: 20,
                  }}
                  whileTap={{ scale: 0.985 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{
                    duration: 0.55,
                    delay: Math.min(index * 0.045, 0.2),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => setSelectedPhoto(photo)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedPhoto(photo);
                    }
                  }}
                  style={{
                    transformStyle: 'preserve-3d',
                    perspective: 1000,
                  }}
                >
                  <div className="photo-image">
                    <img
                      src={photo.image}
                      alt={photo.title}
                      loading="lazy"
                    />

                    <div className="photo-hover">
                      <span>VIEW PHOTOGRAPH</span>
                      <Maximize2 size={19} />
                    </div>

                    {photo.uploaded && (
                      <button
                        type="button"
                        className="remove-upload"
                        aria-label={`Remove ${photo.title}`}
                        title="Remove preview"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeUpload(photo.id);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <div className="photo-info">
                    <div>
                      <h3>{photo.title}</h3>
                      <span>{photo.location}</span>
                    </div>

                    <span className="photo-category">
                      {photo.category}
                    </span>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredPhotos.length === 0 && (
            <div className="empty-gallery">
              <Camera size={30} />

              <h3>Your collection starts here.</h3>

              <p>
                Upload photographs from your device to see them in this space.
              </p>

              <button
                type="button"
                className="upload-button"
                onClick={openUpload}
                disabled={isUploading}
              >
                <Upload size={16} /> UPLOAD PHOTOS
              </button>
            </div>
          )}

          <p className="upload-note">
            Your photographs are uploaded to private AWS S3 storage.
            Previews remain available in this browser session.
          </p>
        </section>

        <motion.section
          className="statement"
          id="about"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={{
            hidden: { opacity: 0, y: 70 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.9, staggerChildren: 0.15 },
            },
          }}
        >
          <motion.div
            className="statement-icon"
            variants={{
              hidden: { opacity: 0, rotate: -70, scale: 0.6 },
              visible: { opacity: 1, rotate: 0, scale: 1 },
            }}
            transition={{ duration: 0.7 }}
          >
            <Camera size={23} strokeWidth={1.3} />
          </motion.div>

          <motion.span
            className="section-label"
            variants={{
              hidden: { opacity: 0, y: 18 },
              visible: { opacity: 1, y: 0 },
            }}
          >
            BEYOND THE LENS
          </motion.span>

          <motion.h2
            variants={{
              hidden: { opacity: 0, y: 35 },
              visible: { opacity: 1, y: 0 },
            }}
          >
            Photography is the<br />art of <em>remembering.</em>
          </motion.h2>

          <motion.p
            variants={{
              hidden: { opacity: 0, y: 25 },
              visible: { opacity: 1, y: 0 },
            }}
          >
            PIXORA is a space dedicated to visual storytelling. A place where
            every photograph captures more than just a moment — it captures
            a feeling.
          </motion.p>
        </motion.section>
      </main>

      <footer className="footer">
        <a href="#home" className="logo">
          PIXORA<span>.</span>
        </a>

        <span>© 2026 PIXORA. STORIES IN EVERY FRAME.</span>

        <a
          href="https://www.instagram.com/"
          target="_blank"
          rel="noreferrer"
          className="social-link"
        >
          <Instagram size={17} /> INSTAGRAM
        </a>
      </footer>

      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            className="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedPhoto.title} photograph`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closePhoto}
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={closePhoto}
              aria-label="Close image"
            >
              <X size={25} />
            </button>

            {filteredPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  className="lightbox-nav lightbox-prev"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigatePhoto(-1);
                  }}
                  aria-label="Previous image"
                >
                  <ChevronLeft size={27} />
                </button>

                <button
                  type="button"
                  className="lightbox-nav lightbox-next"
                  onClick={(event) => {
                    event.stopPropagation();
                    navigatePhoto(1);
                  }}
                  aria-label="Next image"
                >
                  <ChevronRight size={27} />
                </button>
              </>
            )}

            <motion.div
              className="lightbox-content"
              initial={{ scale: 0.94, y: 22 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 22 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={selectedPhoto.image}
                alt={selectedPhoto.title}
              />

              <div className="lightbox-info">
                <div>
                  <h2>{selectedPhoto.title}</h2>
                  <p>{selectedPhoto.location}</p>
                </div>

                <span>{selectedPhoto.category}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
