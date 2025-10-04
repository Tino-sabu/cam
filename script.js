// Camera App with Advanced Controls
class CameraApp {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
        this.stream = null;
        this.currentCamera = 'user';
        this.flashEnabled = false;
        this.photos = JSON.parse(localStorage.getItem('cameraPhotos')) || [];
        
        // Filter settings
        this.filters = {
            exposure: 0,
            brightness: 100,
            contrast: 100,
            sharpness: 0,
            shadows: 0,
            highlights: 0,
            saturation: 100,
            vignette: 0,
            clarity: 0,
            temperature: 0,
            tint: 0,
            blur: 0,
            hue: 0,
            shutter: 5
        };
        
        this.initializeApp();
    }
    
    async initializeApp() {
        this.setupEventListeners();
        await this.requestCameraAccess();
    }
    
    setupEventListeners() {
        // Top controls
        document.getElementById('flashBtn').addEventListener('click', () => this.toggleFlash());
        document.getElementById('switchCameraBtn').addEventListener('click', () => this.switchCamera());
        
        // Bottom controls
        document.getElementById('captureBtn').addEventListener('click', () => this.capturePhoto());
        document.getElementById('adjustBtn').addEventListener('click', () => this.toggleAdjustments());
        document.getElementById('galleryBtn').addEventListener('click', () => this.openGallery());
        
        // Adjustment controls
        document.getElementById('closeControls').addEventListener('click', () => this.closeAdjustments());
        document.getElementById('resetBtn').addEventListener('click', () => this.resetFilters());
        
        // Gallery controls
        document.getElementById('closeGallery').addEventListener('click', () => this.closeGallery());
        
        // Modal controls
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('downloadBtn').addEventListener('click', () => this.downloadPhoto());
        document.getElementById('shareBtn').addEventListener('click', () => this.sharePhoto());
        document.getElementById('deleteBtn').addEventListener('click', () => this.deletePhoto());
        
        // Permission button
        document.getElementById('requestPermission').addEventListener('click', () => this.requestCameraAccess());
        
        // Filter sliders
        this.setupFilterSliders();
        
        // Apply filters on video continuously
        this.startFilterRendering();
    }
    
    setupFilterSliders() {
        const filterIds = [
            'exposure', 'brightness', 'contrast', 'sharpness', 'shadows', 
            'highlights', 'saturation', 'vignette', 'clarity', 'temperature', 
            'tint', 'blur', 'hue', 'shutter'
        ];
        
        filterIds.forEach(id => {
            const slider = document.getElementById(id);
            const valueDisplay = document.getElementById(`${id}Value`);
            
            slider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                this.filters[id] = value;
                
                // Update display value
                if (id === 'shutter') {
                    const shutterSpeeds = ['1/2000', '1/1000', '1/500', '1/250', '1/125', '1/60', '1/30', '1/15', '1/8', '1/4'];
                    valueDisplay.textContent = shutterSpeeds[value - 1] || '1/60';
                } else if (id === 'hue') {
                    valueDisplay.textContent = value + '°';
                } else if (id === 'blur') {
                    valueDisplay.textContent = value.toFixed(1);
                } else {
                    valueDisplay.textContent = value;
                }
                
                // Update slider background gradient
                this.updateSliderBackground(slider, id);
            });
            
            // Initialize slider background
            this.updateSliderBackground(slider, id);
        });
    }
    
    updateSliderBackground(slider, id) {
        const value = parseFloat(slider.value);
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const percentage = ((value - min) / (max - min)) * 100;
        
        slider.style.background = `linear-gradient(to right, #4da6ff 0%, #4da6ff ${percentage}%, rgba(255, 255, 255, 0.2) ${percentage}%, rgba(255, 255, 255, 0.2) 100%)`;
    }
    
    async requestCameraAccess() {
        const loading = document.getElementById('loading');
        const permissionPrompt = document.getElementById('permissionPrompt');
        
        loading.classList.remove('hidden');
        permissionPrompt.classList.remove('active');
        
        try {
            const constraints = {
                video: {
                    facingMode: this.currentCamera,
                    width: { ideal: 4096 },
                    height: { ideal: 2160 },
                    aspectRatio: { ideal: 16/9 }
                },
                audio: false
            };
            
            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.stream;
            
            this.video.addEventListener('loadedmetadata', () => {
                loading.classList.add('hidden');
            });
            
        } catch (error) {
            console.error('Camera access error:', error);
            loading.classList.add('hidden');
            permissionPrompt.classList.add('active');
        }
    }
    
    async switchCamera() {
        this.currentCamera = this.currentCamera === 'user' ? 'environment' : 'user';
        
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
        
        await this.requestCameraAccess();
    }
    
    toggleFlash() {
        const flashBtn = document.getElementById('flashBtn');
        this.flashEnabled = !this.flashEnabled;
        
        if (this.flashEnabled) {
            flashBtn.classList.add('active');
            
            // Enable torch if available
            const track = this.stream?.getVideoTracks()[0];
            if (track && 'torch' in track.getCapabilities()) {
                track.applyConstraints({
                    advanced: [{ torch: true }]
                }).catch(err => console.log('Torch not available:', err));
            }
        } else {
            flashBtn.classList.remove('active');
            
            const track = this.stream?.getVideoTracks()[0];
            if (track && 'torch' in track.getCapabilities()) {
                track.applyConstraints({
                    advanced: [{ torch: false }]
                }).catch(err => console.log('Torch not available:', err));
            }
        }
    }
    
    toggleAdjustments() {
        const controls = document.getElementById('circularControls');
        const adjustBtn = document.getElementById('adjustBtn');
        controls.classList.toggle('active');
        adjustBtn.classList.toggle('active');
    }
    
    closeAdjustments() {
        const controls = document.getElementById('circularControls');
        const adjustBtn = document.getElementById('adjustBtn');
        controls.classList.remove('active');
        adjustBtn.classList.remove('active');
    }
    
    startFilterRendering() {
        // Apply filters to video in real-time using CSS filters
        const applyFilters = () => {
            const f = this.filters;
            
            // Build CSS filter string
            const filterString = `
                brightness(${f.brightness / 100})
                contrast(${f.contrast / 100})
                saturate(${f.saturation / 100})
                hue-rotate(${f.hue}deg)
                blur(${f.blur}px)
            `;
            
            this.video.style.filter = filterString.trim();
            
            requestAnimationFrame(applyFilters);
        };
        
        applyFilters();
    }
    
    capturePhoto() {
        // Flash effect
        document.body.style.backgroundColor = '#fff';
        setTimeout(() => {
            document.body.style.backgroundColor = '#000';
        }, 100);
        
        // Set canvas size to video dimensions
        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;
        
        // Draw video frame
        this.ctx.save();
        this.ctx.scale(-1, 1);
        this.ctx.drawImage(this.video, -this.canvas.width, 0, this.canvas.width, this.canvas.height);
        this.ctx.restore();
        
        // Apply advanced filters
        this.applyAdvancedFilters();
        
        // Convert to image
        const dataUrl = this.canvas.toDataURL('image/jpeg', 0.95);
        
        // Save photo
        this.photos.unshift({
            id: Date.now(),
            dataUrl: dataUrl,
            timestamp: new Date().toISOString()
        });
        
        // Keep only last 50 photos
        if (this.photos.length > 50) {
            this.photos = this.photos.slice(0, 50);
        }
        
        localStorage.setItem('cameraPhotos', JSON.stringify(this.photos));
        
        // Show success animation
        this.showCaptureSuccess();
    }
    
    applyAdvancedFilters() {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        const f = this.filters;
        
        // Process each pixel
        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];
            
            // Exposure adjustment
            if (f.exposure !== 0) {
                const exposure = f.exposure / 100;
                r = r + (255 - r) * exposure;
                g = g + (255 - g) * exposure;
                b = b + (255 - b) * exposure;
            }
            
            // Temperature adjustment (warm/cool)
            if (f.temperature !== 0) {
                const temp = f.temperature / 100;
                if (temp > 0) {
                    r = Math.min(255, r + temp * 50);
                    b = Math.max(0, b - temp * 30);
                } else {
                    r = Math.max(0, r + temp * 30);
                    b = Math.min(255, b - temp * 50);
                }
            }
            
            // Tint adjustment (green/magenta)
            if (f.tint !== 0) {
                const tint = f.tint / 100;
                if (tint > 0) {
                    g = Math.min(255, g + tint * 50);
                } else {
                    r = Math.min(255, r - tint * 25);
                    b = Math.min(255, b - tint * 25);
                }
            }
            
            // Shadows adjustment
            if (f.shadows !== 0) {
                const brightness = (r + g + b) / 3;
                if (brightness < 128) {
                    const shadow = f.shadows / 100;
                    r = Math.min(255, r + shadow * 50);
                    g = Math.min(255, g + shadow * 50);
                    b = Math.min(255, b + shadow * 50);
                }
            }
            
            // Highlights adjustment
            if (f.highlights !== 0) {
                const brightness = (r + g + b) / 3;
                if (brightness > 128) {
                    const highlight = f.highlights / 100;
                    r = Math.max(0, r + highlight * 50);
                    g = Math.max(0, g + highlight * 50);
                    b = Math.max(0, b + highlight * 50);
                }
            }
            
            // Clarity/Definition (edge enhancement)
            if (f.clarity !== 0) {
                const clarity = f.clarity / 100;
                const avg = (r + g + b) / 3;
                r = avg + (r - avg) * (1 + clarity);
                g = avg + (g - avg) * (1 + clarity);
                b = avg + (b - avg) * (1 + clarity);
            }
            
            // Sharpness (simple approach)
            if (f.sharpness > 0) {
                const sharpness = f.sharpness / 100;
                const avg = (r + g + b) / 3;
                r = avg + (r - avg) * (1 + sharpness * 0.5);
                g = avg + (g - avg) * (1 + sharpness * 0.5);
                b = avg + (b - avg) * (1 + sharpness * 0.5);
            }
            
            // Clamp values
            data[i] = Math.max(0, Math.min(255, r));
            data[i + 1] = Math.max(0, Math.min(255, g));
            data[i + 2] = Math.max(0, Math.min(255, b));
        }
        
        this.ctx.putImageData(imageData, 0, 0);
        
        // Apply vignette effect
        if (f.vignette > 0) {
            this.applyVignette(f.vignette / 100);
        }
    }
    
    applyVignette(intensity) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const radius = Math.sqrt(centerX * centerX + centerY * centerY);
        
        const gradient = this.ctx.createRadialGradient(
            centerX, centerY, radius * 0.3,
            centerX, centerY, radius * 1.2
        );
        
        gradient.addColorStop(0, `rgba(0, 0, 0, 0)`);
        gradient.addColorStop(1, `rgba(0, 0, 0, ${intensity * 0.8})`);
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    showCaptureSuccess() {
        const captureBtn = document.getElementById('captureBtn');
        captureBtn.style.transform = 'scale(0.9)';
        setTimeout(() => {
            captureBtn.style.transform = 'scale(1)';
        }, 200);
    }
    
    openGallery() {
        const gallery = document.getElementById('galleryPreview');
        const grid = document.getElementById('galleryGrid');
        
        gallery.classList.add('active');
        
        // Clear and populate gallery
        grid.innerHTML = '';
        
        if (this.photos.length === 0) {
            grid.innerHTML = '<p class="no-photos">No photos yet</p>';
        } else {
            this.photos.forEach(photo => {
                const img = document.createElement('img');
                img.src = photo.dataUrl;
                img.alt = 'Captured photo';
                img.addEventListener('click', () => this.openPhotoModal(photo));
                grid.appendChild(img);
            });
        }
    }
    
    closeGallery() {
        const gallery = document.getElementById('galleryPreview');
        gallery.classList.remove('active');
    }
    
    openPhotoModal(photo) {
        this.currentPhotoId = photo.id;
        const modal = document.getElementById('photoModal');
        const modalImage = document.getElementById('modalImage');
        
        modalImage.src = photo.dataUrl;
        modal.classList.add('active');
    }
    
    closeModal() {
        const modal = document.getElementById('photoModal');
        modal.classList.remove('active');
    }
    
    downloadPhoto() {
        const photo = this.photos.find(p => p.id === this.currentPhotoId);
        if (!photo) return;
        
        const link = document.createElement('a');
        link.href = photo.dataUrl;
        link.download = `photo_${this.currentPhotoId}.jpg`;
        link.click();
    }
    
    async sharePhoto() {
        const photo = this.photos.find(p => p.id === this.currentPhotoId);
        if (!photo) return;
        
        try {
            // Convert data URL to blob
            const response = await fetch(photo.dataUrl);
            const blob = await response.blob();
            const file = new File([blob], `photo_${this.currentPhotoId}.jpg`, { type: 'image/jpeg' });
            
            if (navigator.share) {
                await navigator.share({
                    files: [file],
                    title: 'Photo from Pro Camera',
                    text: 'Check out this photo!'
                });
            } else {
                alert('Sharing is not supported on this device');
            }
        } catch (error) {
            console.error('Share error:', error);
        }
    }
    
    deletePhoto() {
        if (!confirm('Delete this photo?')) return;
        
        this.photos = this.photos.filter(p => p.id !== this.currentPhotoId);
        localStorage.setItem('cameraPhotos', JSON.stringify(this.photos));
        
        this.closeModal();
        this.openGallery();
    }
    
    resetFilters() {
        // Reset all filter values
        this.filters = {
            exposure: 0,
            brightness: 100,
            contrast: 100,
            sharpness: 0,
            shadows: 0,
            highlights: 0,
            saturation: 100,
            vignette: 0,
            clarity: 0,
            temperature: 0,
            tint: 0,
            blur: 0,
            hue: 0,
            shutter: 5
        };
        
        // Update all sliders
        Object.keys(this.filters).forEach(key => {
            const slider = document.getElementById(key);
            if (slider) {
                slider.value = this.filters[key];
                const valueDisplay = document.getElementById(`${key}Value`);
                
                if (key === 'shutter') {
                    valueDisplay.textContent = '1/60';
                } else if (key === 'hue') {
                    valueDisplay.textContent = '0°';
                } else if (key === 'blur') {
                    valueDisplay.textContent = '0.0';
                } else {
                    valueDisplay.textContent = this.filters[key];
                }
                
                this.updateSliderBackground(slider, key);
            }
        });
    }
}

// Initialize the camera app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const app = new CameraApp();
});

// Handle orientation changes
window.addEventListener('orientationchange', () => {
    setTimeout(() => {
        location.reload();
    }, 300);
});

// Prevent pull-to-refresh on mobile
document.body.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) {
        e.preventDefault();
    }
}, { passive: false });

// Prevent double-tap zoom
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, false);
