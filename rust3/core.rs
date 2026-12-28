use url::Url;
pub fn languages() -> Vec<Vec<&'static str>> {
    include_str!("lang.txt")
        .lines()
        .map(|s| s.split('|').collect())
        .collect()
}
pub fn language(code: &str) -> usize {
    languages()
        .iter()
        .position(|l| l[0] == code.trim().split(['-', '_']).next().unwrap_or(""))
        .unwrap_or(1)
}
pub fn allowed(s: &str) -> bool {
    Url::parse(s).is_ok_and(|u| {
        matches!(u.scheme(), "http" | "https")
            && u.host().is_some()
            && u.username().is_empty()
            && u.password().is_none()
    })
}
pub fn target(s: &str) -> Option<String> {
    let s = s.trim();
    if s.is_empty() {
        return None;
    }
    let mut u = if allowed(s) {
        Url::parse(s).ok()?
    } else if s.contains("://") || s.starts_with("javascript:") || s.starts_with("data:") {
        return None;
    } else if s.contains('.') && !s.contains(char::is_whitespace) {
        Url::parse(&format!("https://{s}")).ok()?
    } else {
        let mut u = Url::parse("https://duckduckgo.com/").ok()?;
        u.query_pairs_mut().append_pair("q", s);
        u
    };
    if !allowed(u.as_str()) {
        return None;
    }
    if let Some(q) = u.query() {
        let parts = q
            .split('&')
            .filter(|p| {
                let k = p.split('=').next().unwrap().to_ascii_lowercase();
                !k.starts_with("utm_") && !matches!(k.as_str(), "gclid" | "fbclid" | "msclkid")
            })
            .collect::<Vec<_>>()
            .join("&");
        u.set_query((!parts.is_empty()).then_some(&parts));
    }
    Some(u.to_string())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn locales() {
        let ls = languages();
        assert_eq!(ls.len(), 17);
        for (i, l) in ls.iter().enumerate() {
            assert_eq!(l.len(), 11);
            assert!(l.iter().all(|v| !v.is_empty()));
            assert_eq!(language(l[0]), i)
        }
        assert_eq!(language("si-LK"), 9);
        assert_eq!(language("ta-IN"), 8);
        assert_eq!(language("xx"), 1)
    }
    #[test]
    fn links() {
        assert_eq!(
            target("example.org/?utm_source=a&ok=b#x").unwrap(),
            "https://example.org/?ok=b#x"
        );
        assert_eq!(
            target("a & b").unwrap(),
            "https://duckduckgo.com/?q=a+%26+b"
        );
        for x in [
            "file:///a",
            "javascript:alert(1)",
            "https://a:b@example.org",
            "",
        ] {
            assert!(target(x).is_none())
        }
    }
}
