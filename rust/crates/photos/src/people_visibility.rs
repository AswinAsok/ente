pub struct IgnorePeoplePlan<C> {
    pub existing_is_hidden: bool,
    pub new_groups: Vec<HiddenGroup<C>>,
}

pub struct HiddenGroup<C> {
    pub name: String,
    pub assigned: [C; 1],
    pub is_hidden: bool,
    pub is_pinned: bool,
    pub hide_from_memories: bool,
}

pub fn plan_ignore_people<C>(clusters: impl IntoIterator<Item = C>) -> IgnorePeoplePlan<C> {
    IgnorePeoplePlan {
        existing_is_hidden: true,
        new_groups: clusters
            .into_iter()
            .map(|cluster| HiddenGroup {
                name: String::new(),
                assigned: [cluster],
                is_hidden: true,
                is_pinned: false,
                hide_from_memories: false,
            })
            .collect(),
    }
}

pub enum ShowPersonPlan {
    SetHidden(bool),
    DeleteGroup,
}

pub fn plan_show_person(name: Option<&str>) -> ShowPersonPlan {
    // Match JavaScript trim for names written by existing clients.
    let name = name
        .unwrap_or_default()
        .trim_matches(|c: char| c == '\u{feff}' || (c.is_whitespace() && c != '\u{85}'));
    match name {
        "" | "(hidden)" | "(ignored)" => ShowPersonPlan::DeleteGroup,
        _ => ShowPersonPlan::SetHidden(false),
    }
}
