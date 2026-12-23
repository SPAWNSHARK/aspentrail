// SS Wayfarer desktop shell: one window that loads the bundled site (app/dist) from inside the app.
// Nothing is fetched from github.io; the ship's pages, models and scripts ship inside the .app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running SS Wayfarer");
}
