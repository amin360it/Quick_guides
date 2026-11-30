const x = `#[derive(FromForm)]\\nstruct Login { email: String, remember: bool }\\n\\n#[post(\"/login\", data = \"&lt;form&gt;\")]\\nfn login(form: Form&lt;Login&gt;) -&gt; String {\\n    format!(\"login for {}\", form.email)\\n}`;
console.log(x.length);
