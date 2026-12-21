use ente_auth::icons::{BundledIconSource, IconCatalog};
use serde::Serialize;
use tsify::Tsify;
use wasm_bindgen::prelude::*;

#[derive(Serialize, Tsify)]
#[serde(rename_all = "lowercase")]
enum IconSource {
    Simple,
    Custom,
}

#[derive(Serialize, Tsify)]
pub struct IssuerIcon {
    source: IconSource,
    stem: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[tsify(optional)]
    rgb: Option<u32>,
    fill: bool,
}

#[wasm_bindgen]
pub struct IssuerIconCatalog(IconCatalog);

#[wasm_bindgen]
impl IssuerIconCatalog {
    #[wasm_bindgen(constructor)]
    pub fn new(simple: &[u8], custom: &[u8]) -> Result<IssuerIconCatalog, JsError> {
        Ok(Self(IconCatalog::from_json(simple, custom)?))
    }

    pub fn resolve(
        &self,
        provider: &str,
    ) -> Result<Option<<IssuerIcon as Tsify>::JsType>, JsError> {
        let Some(icon) = self.0.resolve_bundled(provider) else {
            return Ok(None);
        };
        Ok(Some(
            IssuerIcon {
                source: match icon.source {
                    BundledIconSource::Simple => IconSource::Simple,
                    BundledIconSource::Custom => IconSource::Custom,
                },
                stem: icon.stem,
                rgb: icon.rgb,
                fill: icon.fill,
            }
            .into_js()?,
        ))
    }
}
