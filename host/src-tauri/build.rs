fn main() {
	// The site the link points at is built in (SITE in src/main.rs): a new value builds again.
	println!("cargo:rerun-if-env-changed=THRUST_ISSUES_SITE");
	tauri_build::build()
}
