document.addEventListener('DOMContentLoaded', () => {

    const dropZone = document.getElementById('dropZone');
    const imageInput = document.getElementById('imageInput');
    const previewContainer = document.getElementById('previewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const resetBtn = document.getElementById('resetBtn');
    const uploadForm = document.getElementById('uploadForm');
    const terminalLog = document.getElementById('terminalLog');
    const scanOverlay = document.getElementById('scanOverlay');
    const confidenceGauge = document.getElementById('confidenceGauge');
    const confidenceValue = document.getElementById('confidenceValue');
    const submitBtn = document.getElementById('submitBtn');

    // Drag and Drop Logic
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
        dropZone.addEventListener(evt, e => {
            e.preventDefault();
            e.stopPropagation();
        }, false);
    });

    dropZone.addEventListener('click', () => imageInput.click());

    dropZone.addEventListener('drop', (e) => {
        if (e.dataTransfer.files.length) {
            imageInput.files = e.dataTransfer.files;
            handleFiles(e.dataTransfer.files[0]);
        }
    }, false);

    imageInput.addEventListener('change', function () {
        if (this.files.length) handleFiles(this.files[0]);
    });

    function handleFiles(file) {
        if (!file.type.startsWith('image/')) return;
        let reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = function () {
            imagePreview.src = reader.result;
            dropZone.classList.add('d-none');
            previewContainer.classList.remove('d-none');
            
            // Initial animation for Gauge
            updateGauge(0);
            addLog("Image data ingested. Waiting for neural trigger...", "SYS");
        }
    }

    function updateGauge(val) {
        confidenceGauge.style.width = val + '%';
        confidenceValue.innerText = val + '%';
    }

    function addLog(message, prefix = "AI") {
        terminalLog.classList.remove('d-none');
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        entry.innerHTML = `<span>[${prefix}]</span> ${message}`;
        terminalLog.appendChild(entry);
        terminalLog.scrollTop = terminalLog.scrollHeight;
    }

    resetBtn.addEventListener('click', () => {
        imageInput.value = '';
        imagePreview.src = '';
        dropZone.classList.remove('d-none');
        previewContainer.classList.add('d-none');
        terminalLog.classList.add('d-none');
        terminalLog.innerHTML = '';
        updateGauge(0);
    });

    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = imageInput.files[0];
        if (!file) return;

        // UI Prep
        submitBtn.disabled = true;
        scanOverlay.classList.remove('d-none');
        addLog("Initializing YOLO-v8 architectural scan...", "SYS");
        
        const processSteps = [
            "Normalizing pixel tensors...",
            "Extracting high-level features...",
            "Matching against defect database (v14.2)...",
            "Synthesizing results..."
        ];

        let stepIndex = 0;
        const logInterval = setInterval(() => {
            if(stepIndex < processSteps.length) {
                addLog(processSteps[stepIndex]);
                updateGauge(20 + (stepIndex * 20));
                stepIndex++;
            } else {
                clearInterval(logInterval);
            }
        }, 600);

        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch('http://127.0.0.1:5000/detect', { method: 'POST', body: formData });
            if (!response.ok) throw new Error(`Neural feedback: ${response.status}`);

            const data = await response.json();
            data.timestamp = new Date().toISOString();
            
            // Final Gauge update based on results
            const conf = data.detections && data.detections.length > 0 ? 
                         Math.round(data.detections[0].confidence * 100) : 98;
            updateGauge(conf);
            
            addLog(`Scan complete. ${data.detections ? data.detections.length : 0} anomalies detected.`, "SYS");
            
            localStorage.setItem('currentDetection', JSON.stringify(data));
            let history = JSON.parse(localStorage.getItem('detectionHistory') || '[]');
            history.unshift(data);
            if (history.length > 50) history.pop();
            localStorage.setItem('detectionHistory', JSON.stringify(history));

            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);

        } catch (error) {
            clearInterval(logInterval);
            submitBtn.disabled = false;
            scanOverlay.classList.add('d-none');
            addLog(`CRITICAL ERROR: ${error.message}`, "ERR");
            alert("Neural Link Failure: " + error.message);
        }
    });
});
