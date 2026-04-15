from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from ultralytics import YOLO
import os
import uuid
import json
from analytics import analyze_defects

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "uploads"
RESULT_FOLDER = "results"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)

print("Loading YOLO model...")
model = YOLO("model/best.pt")
print("Model loaded successfully!")

@app.route("/detect", methods=["POST"])
def upload():
    if "image" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["image"]
    img_id = str(uuid.uuid4()) + ".jpg"
    save_path = os.path.join(UPLOAD_FOLDER, img_id)
    file.save(save_path)

    # Run detection
    results = model(save_path)[0]

    # Save annotated image
    result_path = os.path.join(RESULT_FOLDER, img_id)
    results.save(filename=result_path)

    # Extract analytics
    analytics = analyze_defects(results)

    return jsonify({
        "image_id": img_id,
        "output_image": f"api/result/{img_id}",
        "analytics": analytics
    })

@app.route("/api/result/<image_id>")
def result(image_id):
    path = os.path.join(RESULT_FOLDER, image_id)
    if os.path.exists(path):
        return send_file(path, mimetype="image/jpeg")
    return jsonify({"error": "Result not found"}), 404

if __name__ == "__main__":
    app.run(debug=True)