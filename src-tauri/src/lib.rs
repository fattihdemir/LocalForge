use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use walkdir::WalkDir;

// ─── Data Structures ─────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileInfo {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub extension: String,
    pub modified: String,
    pub is_dir: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DirScanResult {
    pub total_size: u64,
    pub file_count: u64,
    pub dir_count: u64,
    pub largest_files: Vec<FileInfo>,
    pub extension_stats: HashMap<String, u64>,
    pub duplicates: Vec<Vec<String>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Note {
    pub id: String,
    pub title: String,
    pub content: String,
    pub created_at: String,
    pub updated_at: String,
    pub folder: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ImageProcessOptions {
    pub input_path: String,
    pub output_path: String,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub quality: Option<u8>,
    pub format: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProcessResult {
    pub success: bool,
    pub message: String,
    pub output_path: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatRequest {
    pub model: String,
    pub messages: Vec<ChatMessage>,
    pub stream: bool,
    pub temperature: f32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatResponse {
    pub choices: Vec<ChatChoice>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatChoice {
    pub message: ChatMessage,
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

fn get_app_data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())
}

fn parse_page_range(range_str: &str, max_pages: u32) -> Vec<u32> {
    let mut pages = Vec::new();
    for part in range_str.split(',') {
        let part = part.trim();
        if part.contains('-') {
            let bounds: Vec<&str> = part.split('-').collect();
            if bounds.len() == 2 {
                if let (Ok(start), Ok(end)) = (bounds[0].trim().parse::<u32>(), bounds[1].trim().parse::<u32>()) {
                    for p in start..=end {
                        if p > 0 && p <= max_pages { pages.push(p); }
                    }
                }
            }
        } else if let Ok(p) = part.parse::<u32>() {
            if p > 0 && p <= max_pages { pages.push(p); }
        }
    }
    pages.sort();
    pages.dedup();
    pages
}

// ─── File System Commands ────────────────────────────────────────────────────

fn file_content_fingerprint(path: &str, size: u64) -> Option<u64> {
    use std::hash::Hasher;
    use std::io::{Read, Seek, SeekFrom};

    let mut file = std::fs::File::open(path).ok()?;
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    hasher.write_u64(size);

    const CHUNK_SIZE: usize = 65536; // 64 KB
    let mut buf = vec![0u8; CHUNK_SIZE];

    let n = file.read(&mut buf).ok()?;
    hasher.write(&buf[..n]);

    if size > CHUNK_SIZE as u64 {
        let tail_offset = size.saturating_sub(CHUNK_SIZE as u64);
        if file.seek(SeekFrom::Start(tail_offset)).is_ok() {
            let n_tail = file.read(&mut buf).ok()?;
            hasher.write(&buf[..n_tail]);
        }
    }

    Some(hasher.finish())
}

#[tauri::command]
async fn scan_directory(path: String) -> Result<DirScanResult, String> {
    let dir_path = PathBuf::from(&path);
    if !dir_path.exists() {
        return Err(format!("Directory does not exist: {}", path));
    }

    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;
    let mut dir_count: u64 = 0;
    let mut all_files: Vec<FileInfo> = Vec::new();
    let mut extension_stats: HashMap<String, u64> = HashMap::new();
    let mut size_map: HashMap<u64, Vec<String>> = HashMap::new();

    for entry in WalkDir::new(&dir_path).into_iter().filter_map(|e| e.ok()) {
        let metadata = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };

        let file_path = entry.path().to_string_lossy().to_string();
        let file_name = entry.file_name().to_string_lossy().to_string();

        if metadata.is_dir() {
            dir_count += 1;
            continue;
        }

        file_count += 1;
        let size = metadata.len();
        total_size += size;

        let ext = entry
            .path()
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("no_ext")
            .to_lowercase();

        *extension_stats.entry(ext.clone()).or_insert(0) += size;

        let modified = metadata
            .modified()
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| {
                chrono::DateTime::from_timestamp(d.as_secs() as i64, 0)
                    .map(|dt| dt.format("%Y-%m-%d %H:%M").to_string())
                    .unwrap_or_else(|| "Unknown".to_string())
            })
            .unwrap_or_else(|| "Unknown".to_string());

        all_files.push(FileInfo {
            path: file_path.clone(),
            name: file_name,
            size,
            extension: ext,
            modified,
            is_dir: false,
        });

        if size > 1024 {
            size_map.entry(size).or_default().push(file_path);
        }
    }

    all_files.sort_by(|a, b| b.size.cmp(&a.size));
    let largest_files = all_files.into_iter().take(20).collect();

    let mut content_map: HashMap<(u64, u64), Vec<String>> = HashMap::new();
    for (size, paths) in size_map {
        if paths.len() < 2 {
            continue;
        }
        for p in paths {
            if let Some(fp) = file_content_fingerprint(&p, size) {
                content_map.entry((size, fp)).or_default().push(p);
            }
        }
    }

    let duplicates: Vec<Vec<String>> = content_map
        .into_values()
        .filter(|v| v.len() > 1)
        .collect();

    Ok(DirScanResult {
        total_size,
        file_count,
        dir_count,
        largest_files,
        extension_stats,
        duplicates,
    })
}

// ─── Image Processing ────────────────────────────────────────────────────────

#[tauri::command]
async fn process_image(options: ImageProcessOptions) -> Result<ProcessResult, String> {
    use image::ImageFormat;

    let img = image::open(&options.input_path)
        .map_err(|e| format!("Failed to open image: {}", e))?;

    let img = if options.width.is_some() || options.height.is_some() {
        let w = options.width.unwrap_or(img.width());
        let h = options.height.unwrap_or(img.height());
        img.resize(w, h, image::imageops::FilterType::Lanczos3)
    } else {
        img
    };

    let output_path = options.output_path.clone();
    let format = options.format.as_deref().unwrap_or("png").to_lowercase();
    let img_format = match format.as_str() {
        "jpg" | "jpeg" => ImageFormat::Jpeg,
        "webp" => ImageFormat::WebP,
        "bmp" => ImageFormat::Bmp,
        _ => ImageFormat::Png,
    };

    img.save_with_format(&output_path, img_format)
        .map_err(|e| format!("Failed to save image: {}", e))?;

    Ok(ProcessResult {
        success: true,
        message: "Image processed successfully".into(),
        output_path: Some(output_path),
    })
}

// ─── PDF Commands ────────────────────────────────────────────────────────────

#[tauri::command]
async fn merge_pdfs(input_paths: Vec<String>, output_path: String) -> Result<ProcessResult, String> {
    use lopdf::{Document, Object, ObjectId};

    if input_paths.len() < 2 {
        return Err("Need at least 2 PDF files to merge".to_string());
    }

    // Load all documents
    let mut docs: Vec<Document> = input_paths.iter()
        .map(|p| Document::load(p).map_err(|e| format!("Failed to load {}: {}", p, e)))
        .collect::<Result<Vec<_>, _>>()?;

    // Base document
    let mut base = docs.remove(0);
    let mut next_id = base.max_id + 1;

    // Find base's Pages (page tree root)
    let base_pages_id = {
        let catalog = base.catalog().map_err(|e| e.to_string())?;
        let pages_ref = catalog.get(b"Pages").map_err(|_| "No Pages in catalog".to_string())?;
        match pages_ref {
            Object::Reference(id) => *id,
            _ => return Err("Pages is not a reference".to_string()),
        }
    };

    for doc in docs {
        let page_ids: Vec<ObjectId> = doc.page_iter().collect();

        for page_id in page_ids {
            // Copy the page object and all its descendants into base
            let offset = next_id;

            // Copy relevant objects (page + its resources)
            for (id, obj) in &doc.objects {
                let new_id: ObjectId = (id.0 + offset, id.1);
                base.objects.insert(new_id, obj.clone());
            }

            // Re-map the page id
            let new_page_id: ObjectId = (page_id.0 + offset, page_id.1);

            // Set /Parent on the page to point to base's Pages node
            if let Ok(page_obj) = base.get_object_mut(new_page_id) {
                if let Ok(dict) = page_obj.as_dict_mut() {
                    dict.set("Parent", Object::Reference(base_pages_id));
                }
            }

            // Add page reference to base's Pages /Kids array
            if let Ok(pages_obj) = base.get_object_mut(base_pages_id) {
                if let Ok(pages_dict) = pages_obj.as_dict_mut() {
                    if let Ok(kids) = pages_dict.get_mut(b"Kids") {
                        if let Ok(arr) = kids.as_array_mut() {
                            arr.push(Object::Reference(new_page_id));
                        }
                    }
                    // Increment /Count
                    if let Ok(count_obj) = pages_dict.get(b"Count") {
                        let current = count_obj.as_i64().unwrap_or(0);
                        pages_dict.set("Count", Object::Integer(current + 1));
                    }
                }
            }

            next_id += doc.max_id + 1;
        }

        base.max_id = next_id;
    }

    base.save(&output_path)
        .map_err(|e| format!("Failed to save merged PDF: {}", e))?;

    Ok(ProcessResult {
        success: true,
        message: format!("Merged {} PDFs successfully", input_paths.len()),
        output_path: Some(output_path),
    })
}

#[tauri::command]
async fn split_pdf(path: String, output_path: String, range: String) -> Result<ProcessResult, String> {
    use lopdf::Document;
    
    let mut doc = Document::load(&path)
        .map_err(|e| format!("Failed to load PDF: {}", e))?;
    
    let max_pages = doc.get_pages().len() as u32;
    let selected_pages = parse_page_range(&range, max_pages);
    
    if selected_pages.is_empty() {
        return Err(format!("No valid pages in range '{}' (PDF has {} pages)", range, max_pages));
    }

    // Keep only selected pages by deleting the rest
    let all_page_nums: Vec<u32> = doc.get_pages().keys().cloned().collect();
    let pages_to_delete: Vec<u32> = all_page_nums.into_iter()
        .filter(|p| !selected_pages.contains(p))
        .collect();
    
    doc.delete_pages(&pages_to_delete);
    doc.compress();
    doc.save(&output_path)
        .map_err(|e| format!("Failed to save split PDF: {}", e))?;

    Ok(ProcessResult {
        success: true,
        message: format!("Saved {} page(s) to output", selected_pages.len()),
        output_path: Some(output_path),
    })
}

#[tauri::command]
async fn extract_pdf_text(path: String) -> Result<String, String> {
    use lopdf::Document;

    let doc = Document::load(&path)
        .map_err(|e| format!("Failed to load PDF: {}", e))?;

    let mut text_parts: Vec<String> = Vec::new();
    let pages = doc.get_pages();

    let mut page_nums: Vec<u32> = pages.keys().cloned().collect();
    page_nums.sort();

    for page_num in page_nums {
        match doc.extract_text(&[page_num]) {
            Ok(page_text) if !page_text.is_empty() => {
                text_parts.push(format!("--- Page {} ---\n{}", page_num, page_text));
            }
            _ => {
                text_parts.push(format!("--- Page {} --- (no text)", page_num));
            }
        }
    }

    if text_parts.is_empty() {
        Ok("No extractable text found in this PDF.".to_string())
    } else {
        Ok(text_parts.join("\n\n"))
    }
}

#[tauri::command]
async fn get_pdf_page_count(path: String) -> Result<u32, String> {
    use lopdf::Document;
    let doc = Document::load(&path)
        .map_err(|e| format!("Failed to load PDF: {}", e))?;
    Ok(doc.get_pages().len() as u32)
}

// ─── Video (FFmpeg) ───────────────────────────────────────────────────────────

#[tauri::command]
async fn trim_video(
    input_path: String,
    output_path: String,
    start_seconds: f64,
    end_seconds: f64,
    ffmpeg_path: Option<String>,
) -> Result<ProcessResult, String> {
    let duration = end_seconds - start_seconds;
    if duration <= 0.0 {
        return Err("End time must be greater than start time".to_string());
    }

    let default_ffmpeg = "C:\\Users\\FATIH\\Desktop\\ALL\\ffmpegOpenSource\\ffmpeg.exe".to_string();
    let bin = ffmpeg_path.filter(|s| !s.trim().is_empty()).unwrap_or(default_ffmpeg);
    let status = std::process::Command::new(&bin)
        .args(["-i", &input_path, "-ss", &start_seconds.to_string(),
               "-t", &duration.to_string(), "-c", "copy", "-y", &output_path])
        .status()
        .map_err(|_| format!("'{}' not found or failed to execute", bin))?;

    if status.success() {
        Ok(ProcessResult { success: true, message: "Video trimmed".into(), output_path: Some(output_path) })
    } else {
        Err("FFmpeg processing failed".to_string())
    }
}

#[tauri::command]
async fn compress_video(
    input_path: String,
    output_path: String,
    crf: u8,
    ffmpeg_path: Option<String>,
) -> Result<ProcessResult, String> {
    let default_ffmpeg = "C:\\Users\\FATIH\\Desktop\\ALL\\ffmpegOpenSource\\ffmpeg.exe".to_string();
    let bin = ffmpeg_path.filter(|s| !s.trim().is_empty()).unwrap_or(default_ffmpeg);
    let status = std::process::Command::new(&bin)
        .args(["-i", &input_path, "-vcodec", "libx264",
               "-crf", &crf.to_string(), "-preset", "medium", "-y", &output_path])
        .status()
        .map_err(|_| format!("'{}' not found or failed to execute", bin))?;

    if status.success() {
        Ok(ProcessResult { success: true, message: "Video compressed".into(), output_path: Some(output_path) })
    } else {
        Err("FFmpeg compression failed".to_string())
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct YouTubeVideo {
    pub id: String,
    pub title: String,
    pub thumb: String,
    pub is_playlist: bool,
    pub channel: Option<String>,
}

#[tauri::command]
async fn search_youtube(query: String) -> Result<Vec<YouTubeVideo>, String> {
    let url = format!("https://www.youtube.com/results?search_query={}", urlencoding::encode(&query));
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| e.to_string())?;

    let html = client.get(&url).send().await.map_err(|e| e.to_string())?.text().await.map_err(|e| e.to_string())?;

    // Extract ytInitialData
    let start_str = "var ytInitialData = ";
    let end_str = ";</script>";
    
    let start_idx = html.find(start_str).ok_or("Could not find ytInitialData")? + start_str.len();
    let remaining = &html[start_idx..];
    let end_idx = remaining.find(end_str).ok_or("Could not find end of ytInitialData")?;
    
    let json_str = &remaining[..end_idx];
    let data: serde_json::Value = serde_json::from_str(json_str).map_err(|e| e.to_string())?;

    let mut items_list = Vec::new();

    // Navigate JSON
    if let Some(contents) = data["contents"]["twoColumnSearchResultsRenderer"]["primaryContents"]["sectionListRenderer"]["contents"].as_array() {
        for section in contents {
            if let Some(items) = section["itemSectionRenderer"]["contents"].as_array() {
                for item in items {
                    if let Some(renderer) = item.get("videoRenderer") {
                        if let (Some(id), Some(title)) = (renderer["videoId"].as_str(), renderer["title"]["runs"][0]["text"].as_str()) {
                            let thumb = renderer["thumbnail"]["thumbnails"][0]["url"].as_str().unwrap_or("").to_string();
                            let channel = renderer["ownerText"]["runs"][0]["text"]
                                .as_str()
                                .or_else(|| renderer["shortBylineText"]["runs"][0]["text"].as_str())
                                .map(|s| s.to_string());

                            items_list.push(YouTubeVideo {
                                id: id.to_string(),
                                title: title.to_string(),
                                thumb,
                                is_playlist: false,
                                channel,
                            });
                            if items_list.len() >= 20 { break; }
                        }
                    } else if let Some(renderer) = item.get("playlistRenderer") {
                        let id = renderer["playlistId"].as_str();
                        let title = renderer["title"]["simpleText"].as_str()
                            .or_else(|| renderer["title"]["runs"][0]["text"].as_str());
                        
                        if let (Some(id), Some(title)) = (id, title) {
                            let thumb = renderer["thumbnails"][0]["thumbnails"][0]["url"].as_str().unwrap_or("").to_string();
                            let channel = renderer["shortBylineText"]["runs"][0]["text"].as_str().map(|s| s.to_string());

                            items_list.push(YouTubeVideo {
                                id: id.to_string(),
                                title: format!("📁 Oynatma Listesi: {}", title),
                                thumb,
                                is_playlist: true,
                                channel,
                            });
                            if items_list.len() >= 20 { break; }
                        }
                    }
                }
            }
            if items_list.len() >= 20 { break; }
        }
    }

    Ok(items_list)
}

// ─── AI Commands ─────────────────────────────────────────────────────────────

#[tauri::command]
async fn check_ai_connection() -> Result<Vec<String>, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(3))
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client
        .get("http://localhost:1234/v1/models")
        .send()
        .await
        .map_err(|_| "Cannot connect to LM Studio".to_string())?;

    let json: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    let models = json["data"]
        .as_array()
        .map(|arr| arr.iter()
            .filter_map(|m| m["id"].as_str().map(|s| s.to_string()))
            .collect::<Vec<_>>())
        .unwrap_or_default();

    Ok(models)
}

#[tauri::command]
async fn send_ai_message(messages: Vec<ChatMessage>, model: String) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;

    let request = ChatRequest { model, messages, stream: false, temperature: 0.7 };

    let resp = client
        .post("http://localhost:1234/v1/chat/completions")
        .json(&request)
        .send()
        .await
        .map_err(|e| format!("Failed to reach AI: {}", e))?;

    let status = resp.status();
    if !status.is_success() {
        let err_text = resp.text().await.unwrap_or_else(|_| "Unknown error".into());
        return Err(format!("AI Error ({}): {}", status, err_text));
    }

    let chat_resp: ChatResponse = resp.json().await
        .map_err(|e| format!("Failed to parse AI response: {}", e))?;

    chat_resp.choices.into_iter().next()
        .map(|c| c.message.content)
        .ok_or_else(|| "No response from AI".to_string())
}

// ─── Notes Commands ───────────────────────────────────────────────────────────

#[tauri::command]
async fn save_note(app: tauri::AppHandle, note: Note) -> Result<(), String> {
    let data_dir = get_app_data_dir(&app)?;
    let notes_dir = data_dir.join("notes");
    std::fs::create_dir_all(&notes_dir).map_err(|e| e.to_string())?;

    let file_path = notes_dir.join(format!("{}.json", note.id));
    let json = serde_json::to_string_pretty(&note).map_err(|e| e.to_string())?;
    std::fs::write(&file_path, json).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn load_notes(app: tauri::AppHandle) -> Result<Vec<Note>, String> {
    let data_dir = get_app_data_dir(&app)?;
    let notes_dir = data_dir.join("notes");

    if !notes_dir.exists() {
        return Ok(Vec::new());
    }

    let mut notes: Vec<Note> = Vec::new();
    for entry in std::fs::read_dir(&notes_dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        if entry.path().extension().and_then(|e| e.to_str()) == Some("json") {
            let content = std::fs::read_to_string(entry.path()).map_err(|e| e.to_string())?;
            if let Ok(note) = serde_json::from_str::<Note>(&content) {
                notes.push(note);
            }
        }
    }

    notes.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    Ok(notes)
}

#[tauri::command]
async fn delete_note(app: tauri::AppHandle, note_id: String) -> Result<(), String> {
    let data_dir = get_app_data_dir(&app)?;
    let file_path = data_dir.join("notes").join(format!("{}.json", note_id));
    if file_path.exists() {
        std::fs::remove_file(&file_path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ─── Open Explorer ────────────────────────────────────────────────────────────

#[tauri::command]
async fn open_in_explorer(path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        let cmd = if cfg!(target_os = "macos") { "open" } else { "xdg-open" };
        std::process::Command::new(cmd)
            .arg(&path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ─── App Entry ────────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            scan_directory,
            process_image,
            merge_pdfs,
            split_pdf,
            extract_pdf_text,
            get_pdf_page_count,
            trim_video,
            compress_video,
            check_ai_connection,
            send_ai_message,
            save_note,
            load_notes,
            delete_note,
            open_in_explorer,
            search_youtube,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
