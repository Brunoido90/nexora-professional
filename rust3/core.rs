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

pub fn advertising(uri: &str) -> bool {
    let Ok(url) = Url::parse(uri) else {
        return false;
    };
    if !matches!(url.scheme(), "https" | "http") {
        return false;
    }
    let Some(host) = url.domain() else {
        return false;
    };
    let mut name = host.trim_end_matches('.');
    loop {
        if matches!(
            name,
            "doubleclick.net"
                | "googlesyndication.com"
                | "googleadservices.com"
                | "googletagservices.com"
                | "securepubads.g.doubleclick.net"
                | "ads.google.com"
                | "adservice.google.com"
                | "amazon-adsystem.com"
                | "ads.yahoo.com"
                | "ads.twitter.com"
                | "ads.linkedin.com"
                | "ads.reddit.com"
                | "ads.tiktok.com"
                | "ads.microsoft.com"
                | "ads.msn.com"
                | "adnxs.com"
                | "criteo.com"
                | "criteo.net"
                | "pubmatic.com"
                | "rubiconproject.com"
                | "openx.net"
                | "adsrvr.org"
                | "adform.net"
                | "advertising.com"
                | "casalemedia.com"
                | "smartadserver.com"
                | "taboola.com"
                | "outbrain.com"
                | "teads.tv"
                | "moatads.com"
                | "bidswitch.net"
                | "yieldmo.com"
                | "adroll.com"
                | "indexww.com"
                | "media.net"
                | "serving-sys.com"
                | "contextweb.com"
                | "sharethrough.com"
                | "33across.com"
                | "lijit.com"
                | "adtech.de"
                | "adtechus.com"
                | "adscale.de"
                | "adition.com"
                | "adserver.com"
                | "adfox.ru"
                | "adzerk.net"
                | "doubleverify.com"
                | "smaato.net"
                | "adcolony.com"
                | "exelator.com"
                | "zemanta.com"
                | "revcontent.com"
                | "mgid.com"
                | "adsafeprotected.com"
                | "quantserve.com"
                | "ad.gt"
                | "ad-delivery.net"
                | "buysellads.com"
                | "bannerflow.com"
                | "ads.example.invalid"
        ) {
            return true;
        }
        let Some((_, suffix)) = name.split_once('.') else {
            return false;
        };
        name = suffix
    }
}
#[test]
fn ad_domains() {
    for u in [
        "https://Doubleclick.NET/ad",
        "http://x.y.googlesyndication.com./x",
        "https://ads.yahoo.com:8443/",
    ] {
        assert!(advertising(u))
    }
    for u in [
        "https://notdoubleclick.net",
        "https://doubleclick.net.example.org",
        "https://example.org/?ads=doubleclick.net",
        "https://doubleclick.net@example.org",
        "https://vijaifoundationswiss.com/en/",
        "https://translate.googleapis.com",
        "data:text/plain,ads.yahoo.com",
        "bad",
    ] {
        assert!(!advertising(u))
    }
}
