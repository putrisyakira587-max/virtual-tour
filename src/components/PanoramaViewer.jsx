import { useEffect, useRef, useState } from "react";
import Marzipano from "marzipano";
import { scenes } from "../data/scenes";
import { db } from "../firebase";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import "./viewer.css";

export default function PanoramaViewer() {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [annotations, setAnnotations] = useState({});
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const currentSceneRef = useRef(null);
  const hotspotRefs = useRef([]);
  const scenesCache = useRef({});

  // 1. Ambil data dari Firebase secara Realtime
  useEffect(() => {
    // Inisialisasi awal dengan data default dari scenes.js
    const initial = {};
    scenes.forEach(s => {
      initial[s.id] = s.annotations || [];
    });
    setAnnotations(initial);

    console.log("Mencoba mendengarkan data dari Firestore...");
    const docRef = doc(db, "tour_settings", "annotations");
    
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const cloudData = docSnap.data();
        console.log("Data Cloud terupdate:", cloudData);
        
        const merged = {};
        scenes.forEach(s => {
          merged[s.id] = cloudData[s.id] || s.annotations || [];
        });

        setAnnotations(prev => {
          if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
          return merged;
        });
      } else {
        console.log("Dokumen Firestore belum ada. Menggunakan data default.");
      }
      setLoading(false);
    }, (error) => {
      console.error("Gagal mendengarkan Firebase:", error);
      // Jika gagal (biasanya karena Rules), kita tetap lanjut menggunakan data default
      console.warn("Menggunakan data lokal karena gagal sinkronisasi Cloud.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Fungsi untuk simpan ke Firebase (Cloud)
  const saveToCloud = async (newAnnotations) => {
    try {
      await setDoc(doc(db, "tour_settings", "annotations"), newAnnotations);
    } catch (error) {
      console.error("GAGAL simpan ke Cloud:", error);
      alert("Gagal menyimpan ke Cloud: " + error.message);
    }
  };

  // Main Effect: Menangani inisialisasi viewer, perpindahan scene, dan render hotspot
  useEffect(() => {
    if (loading || !containerRef.current) return;

    // 1. Inisialisasi Viewer jika belum ada
    if (!viewerRef.current) {
      console.log("Inisialisasi Marzipano Viewer...");
      viewerRef.current = new Marzipano.Viewer(containerRef.current, {
        controls: { mouseViewMode: 'drag' }
      });
    }

    // 2. Switch/Create Scene dengan Caching agar tidak duplikat
    const sceneData = scenes[index];
    if (!scenesCache.current[index]) {
      console.log(`Membuat scene baru untuk index: ${index} (${sceneData.name})`);
      const source = Marzipano.ImageUrlSource.fromString(sceneData.image);
      const geometry = new Marzipano.EquirectGeometry([{ width: 4000 }]);
      const limiter = Marzipano.RectilinearView.limit.traditional(4000, 130 * Math.PI / 180);
      const view = new Marzipano.RectilinearView({ yaw: 0, pitch: 0, fov: Math.PI / 2 }, limiter);

      scenesCache.current[index] = viewerRef.current.createScene({
        source,
        geometry,
        view,
        pinFirstLevel: true
      });
    }

    const scene = scenesCache.current[index];
    currentSceneRef.current = scene;
    scene.switchTo();

    // 3. Render Hotspots
    renderHotspots();

    // Cleanup hotspots saat effect dibersihkan (sebelum run berikutnya)
    return () => {
      clearAllHotspots();
    };

  }, [index, loading, annotations, isEditing]);

  const clearAllHotspots = () => {
    if (hotspotRefs.current) {
      hotspotRefs.current.forEach(hs => {
        try {
          hs.container().destroyHotspot(hs);
        } catch (err) {
          // Hotspot mungkin sudah dihapus
        }
      });
    }
    hotspotRefs.current = [];
  };

  const renderHotspots = () => {
    const scene = currentSceneRef.current;
    if (!scene) return;

    // Bersihkan yang lama dulu
    clearAllHotspots();

    const sceneId = scenes[index].id;
    const sceneAnnotations = annotations[sceneId] || [];
    
    console.log(`Rendering ${sceneAnnotations.length} hotspots untuk scene ${sceneId}`);
    
    sceneAnnotations.forEach(ann => {
      const hs = createHotspot(scene, ann);
      hotspotRefs.current.push(hs);
    });
  };

  const createHotspot = (scene, ann) => {

    const element = document.createElement('div');
    element.className = `hotspot ${ann.type === 'link' ? 'hotspot-link' : 'hotspot-info'}`;
    
    if (ann.type === 'link') {
      const icon = document.createElement('span');
      icon.innerText = '➜';
      icon.className = 'hotspot-icon';
      element.appendChild(icon);
    } else {
      const infoIcon = document.createElement('div');
      infoIcon.innerText = 'i';
      infoIcon.className = 'hotspot-type-icon-info';
      element.appendChild(infoIcon);
    }

    const textElement = document.createElement('span');
    textElement.innerText = ann.text;
    textElement.className = 'hotspot-text';
    element.appendChild(textElement);

    // Click behavior (hanya jalan jika TIDAK sedang edit)
    element.onclick = (e) => {
      if (isEditing) return; 
      
      if (ann.type === 'link') {
        const targetIndex = scenes.findIndex(s => s.id === ann.targetSceneId);
        if (targetIndex !== -1) {
          setIndex(targetIndex);
        }
      } else {
        alert(`Informasi: ${ann.text}\n\n${ann.description || '(Tidak ada deskripsi)'}`);
      }
    };
    
    if (!isEditing) {
      element.style.cursor = 'pointer';
    } else {
      element.style.cursor = 'move';
    }

    // --- FITUR EDIT & HAPUS ---
    const controls = document.createElement('div');
    controls.className = 'hotspot-controls';

    const editBtn = document.createElement('button');
    editBtn.innerText = 'Edit';
    editBtn.className = 'hotspot-edit';
    editBtn.onclick = (e) => {
      e.stopPropagation();
      const newText = prompt('Ubah teks label:', ann.text);
      if (newText !== null) {
        let newTargetId = ann.targetSceneId;
        let newDesc = ann.description;

        if (ann.type === 'link') {
          const sceneList = scenes.map((s, i) => `${i + 1}: ${s.name}`).join('\n');
          const choice = prompt(`Pilih nomor tujuan (1-${scenes.length}):\n${sceneList}`, 
            scenes.findIndex(s => s.id === ann.targetSceneId) + 1);
          const idx = parseInt(choice, 10) - 1;
          if (!isNaN(idx) && scenes[idx]) {
            newTargetId = scenes[idx].id;
          }
        } else {
          newDesc = prompt('Ubah deskripsi info:', ann.description || '');
        }
        updateAnnotation(ann.id, { text: newText, targetSceneId: newTargetId, description: newDesc });
      }
    };

    const deleteBtn = document.createElement('button');
    deleteBtn.innerText = 'Hapus';
    deleteBtn.className = 'hotspot-delete';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      if (confirm(`Hapus ${ann.type === 'link' ? 'link' : 'info'} "${ann.text}"?`)) {
        deleteAnnotation(ann.id);
      }
    };

    controls.appendChild(editBtn);
    controls.appendChild(deleteBtn);
    element.appendChild(controls);

    // --- FITUR DRAG (GESER POSISI) ---
    if (isEditing) {
      let isDragging = false;
      
      const onMouseDown = (e) => {
        isDragging = true;
        e.stopPropagation();
        containerRef.current.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      };

      const onMouseMove = (e) => {
        if (!isDragging || !viewerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const view = viewerRef.current.scene().view();
        const coords = view.screenToCoordinates({ x, y });
        
        // Update posisi visual langsung untuk responsivitas
        const hs = scene.hotspotContainer().hotspotByElement(element);
        if (hs) hs.setPosition({ yaw: coords.yaw, pitch: coords.pitch });
      };

      const onMouseUp = (e) => {
        if (!isDragging) return;
        isDragging = false;
        containerRef.current.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);

        // Simpan posisi baru ke database
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const view = viewerRef.current.scene().view();
        const coords = view.screenToCoordinates({ x, y });
        
        updateAnnotation(ann.id, { yaw: coords.yaw, pitch: coords.pitch });
      };

      element.addEventListener('mousedown', onMouseDown);
    }

    return scene.hotspotContainer().createHotspot(element, { yaw: ann.yaw, pitch: ann.pitch });
  };

  const updateAnnotation = (id, updates) => {
    setAnnotations(prev => {
      const sceneId = scenes[index].id;
      const updatedSceneAnnotations = (prev[sceneId] || []).map(ann => 
        ann.id === id ? { ...ann, ...updates } : ann
      );
      const newAllAnnotations = { ...prev, [sceneId]: updatedSceneAnnotations };
      saveToCloud(newAllAnnotations);
      return newAllAnnotations;
    });
  };

  const deleteAnnotation = (id) => {
    setAnnotations(prev => {
      const sceneId = scenes[index].id;
      const updatedSceneAnnotations = (prev[sceneId] || []).filter(ann => ann.id !== id);
      const newAllAnnotations = { ...prev, [sceneId]: updatedSceneAnnotations };
      saveToCloud(newAllAnnotations);
      return newAllAnnotations;
    });
  };

  const handleContainerClick = (e) => {
    if (!isEditing || !currentSceneRef.current) return;

    if (e.target.closest('.hotspot')) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const view = currentSceneRef.current.view();
    const coords = view.screenToCoordinates({ x, y });

    const choice = prompt('Pilih tipe tanda:\n1. Link (Pindah Ruangan)\n2. Info (Baca Teks)');
    
    if (choice === '1') {
      const text = prompt('Masukkan nama ruangan tujuan (contoh: "Ke Ruang Tamu"):');
      if (text) {
        const sceneList = scenes.map((s, i) => `${i + 1}: ${s.name}`).join('\n');
        const scChoice = prompt(`Pilih nomor ruangan tujuan (1-${scenes.length}):\n${sceneList}`);
        const idx = parseInt(scChoice, 10) - 1;
        if (!isNaN(idx) && scenes[idx]) {
          addAnnotation({
            type: 'link',
            yaw: coords.yaw,
            pitch: coords.pitch,
            text,
            targetSceneId: scenes[idx].id
          });
        }
      }
    } else if (choice === '2') {
      const text = prompt('Masukkan judul informasi (contoh: "Tentang Gedung Ini"):');
      if (text) {
        const description = prompt('Masukkan isi deskripsi informasinya:');
        if (description) {
          addAnnotation({
            type: 'info',
            yaw: coords.yaw,
            pitch: coords.pitch,
            text,
            description
          });
        }
      }
    }
  };

  const addAnnotation = (newAnnBase) => {
    setAnnotations(prev => {
      const sceneId = scenes[index].id;
      const newAnn = {
        id: Date.now().toString(),
        ...newAnnBase
      };
      const newAllAnnotations = {
        ...prev,
        [sceneId]: [...(prev[sceneId] || []), newAnn]
      };
      saveToCloud(newAllAnnotations);
      return newAllAnnotations;
    });
  };


  const resetAll = () => {
    if (confirm('Hapus SEMUA label di semua scene? Tindakan ini tidak bisa dibatalkan.')) {
      const initial = {};
      scenes.forEach(s => {
        initial[s.id] = [];
      });
      setAnnotations(initial);
      saveToCloud(initial);
    }
  };

  const next = () => {
    setIndex((prev) => (prev + 1) % scenes.length);
  };

  const prev = () => {
    setIndex((prev) => (prev === 0 ? scenes.length - 1 : prev - 1));
  };

  const handleSceneChange = (e) => {
    setIndex(parseInt(e.target.value, 10));
  };

  const zoomIn = () => {
    if (!viewerRef.current) return;
    const view = viewerRef.current.scene().view();
    view.setParameters({ fov: view.fov() - 0.1 });
  };

  const zoomOut = () => {
    if (!viewerRef.current) return;
    const view = viewerRef.current.scene().view();
    view.setParameters({ fov: view.fov() + 0.1 });
  };

  if (loading) {
    return <div className="loading">Memuat data dari Cloud...</div>;
  }

  return (
    <div className="wrap">
      {/* Top Bar / Branding */}
      <div className="top-bar">
        <div className="logo-section">
          <img src="/favicon.svg" alt="Logo" className="logo-img" />
          <span className="logo-text">Panorama Tour</span>
        </div>
        
        {isEditing && (
          <button className="btn reset-btn-top" onClick={resetAll}>
            Reset All Labels
          </button>
        )}
      </div>

      <div 
        ref={containerRef} 
        className={`viewer ${isEditing ? 'editing' : ''}`} 
        onClick={handleContainerClick}
      />

      <div className="controls">
        <button className="btn nav-btn" onClick={prev} title="Previous Scene">
          &lt;
        </button>

        <div className="scene-selector-wrap">
          <select 
            className="scene-select" 
            value={index} 
            onChange={handleSceneChange}
          >
            {scenes.map((s, i) => (
              <option key={s.id} value={i}>
                {s.name || `Scene ${i + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div className="zoom-controls">
          <button className="btn zoom-btn" onClick={zoomIn} title="Zoom In">
            +
          </button>
          <button className="btn zoom-btn" onClick={zoomOut} title="Zoom Out">
            -
          </button>
        </div>

        <button 
          className={`btn mode-btn ${isEditing ? 'active' : ''}`} 
          onClick={() => setIsEditing(!isEditing)}
        >
          {isEditing ? 'Selesai' : 'Edit Mode'}
        </button>

        <button className="btn nav-btn" onClick={next} title="Next Scene">
          &gt;
        </button>
      </div>
    </div>
  );
}