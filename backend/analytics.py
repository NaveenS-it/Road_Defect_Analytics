def analyze_defects(results):
    defects = {"pathole": 0, "crack": 0, "wear": 0}
    scores = []
    defect_list = []
    spatial = {"left": 0, "right": 0, "top": 0, "bottom": 0, "center": 0}
    
    total_area_pct = 0.0
    img_h, img_w = 0, 0
    if hasattr(results, 'orig_shape'):
        img_h, img_w = results.orig_shape

    if hasattr(results, 'boxes') and results.boxes is not None:
        for idx, box in enumerate(results.boxes):
            cls_id = int(box.cls[0].item())
            # Safely get class names
            class_name = "unknown"
            if hasattr(results, 'names') and cls_id in results.names:
                class_name = results.names[cls_id].lower()
            
            conf = float(box.conf[0].item())
            scores.append(conf)
            
            # Map class name
            defect_type = "Other"
            if "pathole" in class_name:
                defects["pathole"] += 1
                defect_type = "Pathole"
            elif "crack" in class_name:
                defects["crack"] += 1
                defect_type = "Crack"
            elif "wear" in class_name or "rut" in class_name or "surface" in class_name:
                defects["wear"] += 1
                defect_type = "Surface Wear"
            else:
                if cls_id == 0:
                    defects["pathole"] += 1
                    defect_type = "Pathole"
                elif cls_id == 1:
                    defects["crack"] += 1
                    defect_type = "Crack"
                else:
                    defects["wear"] += 1
                    defect_type = "Surface Wear"

            # Calculate box properties
            area_pct = 0.0
            loc_str = "Center"
            if img_h > 0 and img_w > 0 and hasattr(box, 'xyxy'):
                coords = box.xyxy[0].tolist() # [x1, y1, x2, y2]
                x1, y1, x2, y2 = coords
                w = x2 - x1
                h = y2 - y1
                area = w * h
                area_pct = round((area / (img_w * img_h)) * 100, 2)
                total_area_pct += area_pct
                
                # Spatial mapping
                cx = x1 + w/2
                cy = y1 + h/2
                
                is_centered = True
                if cx < img_w * 0.33:
                    spatial["left"] += 1
                    loc_str = "Left"
                    is_centered = False
                elif cx > img_w * 0.66:
                    spatial["right"] += 1
                    loc_str = "Right"
                    is_centered = False
                    
                if cy < img_h * 0.33:
                    spatial["top"] += 1
                    if loc_str == "Center": loc_str = "Top"
                    else: loc_str = "Top " + loc_str
                    is_centered = False
                elif cy > img_h * 0.66:
                    spatial["bottom"] += 1
                    if loc_str == "Center": loc_str = "Bottom"
                    else: loc_str = "Bottom " + loc_str
                    is_centered = False
                    
                if is_centered:
                    spatial["center"] += 1

            # Determine urgency
            urgency = "Low"
            if defect_type == "Pathole" and area_pct > 2.0:
                urgency = "Critical"
            elif defect_type == "Pathole" or area_pct > 3.0:
                urgency = "High"
            elif defect_type == "Crack" and conf > 0.8:
                urgency = "Medium"
                
            defect_list.append({
                "id": f"DEF-{idx+1001}",
                "type": defect_type,
                "confidence": round(conf * 100, 1),
                "area_pct": area_pct,
                "location": loc_str,
                "urgency": urgency
            })

    # Calculations
    avg_conf = sum(scores) / len(scores) if scores else 0.0
    highest_conf = max(scores) if scores else 0.0
    lowest_conf = min(scores) if scores else 0.0
    
    total = defects["pathole"] + defects["crack"] + defects["wear"]
    
    # Safety score base 100
    safety_penalty = (defects["pathole"] * 15) + (defects["crack"] * 5) + (defects["wear"] * 2) + (total_area_pct * 2)
    safety_score = max(0, min(100, round(100 - safety_penalty, 1)))
    
    # Est Repair Cost heuristic
    cost = (defects["pathole"] * 120) + (defects["crack"] * 45) + (defects["wear"] * 20) + (total_area_pct * 8)
    cost = round(cost, 2)
    
    severity = "Low"
    if total > 5 or defects["pathole"] >= 2 or safety_score < 50:
        severity = "High"
    elif total >= 2 or safety_score < 80:
        severity = "Medium"

    return {
        "defects": defects,
        "severity_level": severity,
        "safety_score": safety_score,
        "estimated_cost": cost,
        "total_area_affected": round(total_area_pct, 2),
        "spatial": spatial,
        "defect_list": defect_list,
        "avg_confidence": avg_conf,
        "highest_confidence": highest_conf,
        "lowest_confidence": lowest_conf
    }