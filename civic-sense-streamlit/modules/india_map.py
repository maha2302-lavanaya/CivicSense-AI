"""Offline-capable interactive India civic hotspot density map built with Plotly."""

from __future__ import annotations

from typing import Any

import plotly.graph_objects as go

# Same India mainland coastline polygon [lat, lng] as the original React SVG map
INDIA_OUTLINE = [
    (37.0, 74.7), (36.5, 76.2), (35.6, 77.9), (34.4, 79.1), (33.0, 79.0),
    (31.7, 78.9), (30.7, 80.1), (29.4, 80.3), (28.7, 81.2), (27.9, 82.5),
    (27.4, 84.3), (26.8, 86.2), (26.6, 88.1), (27.3, 88.9), (28.0, 89.0),
    (27.5, 90.4), (27.8, 92.2), (28.9, 93.7), (29.3, 95.8), (28.4, 97.1),
    (27.3, 96.4), (26.2, 95.1), (24.6, 94.6), (22.9, 93.2), (22.1, 92.6),
    (23.7, 92.1), (24.9, 91.6), (25.2, 89.9), (24.1, 88.9), (22.5, 89.0),
    (21.6, 88.0), (21.3, 86.9), (20.1, 86.5), (19.1, 84.8), (17.7, 83.3),
    (16.1, 81.2), (14.4, 80.2), (13.0, 80.3), (11.3, 79.9), (10.3, 79.8),
    (9.2, 79.2), (8.1, 77.5), (8.8, 76.6), (10.1, 76.2), (11.9, 75.4),
    (13.4, 74.7), (15.4, 73.8), (17.4, 73.2), (19.1, 72.8), (20.7, 72.8),
    (21.8, 72.3), (20.9, 70.6), (22.2, 69.0), (23.3, 68.5), (24.3, 69.8),
    (24.9, 71.1), (26.7, 70.0), (28.3, 71.2), (29.9, 73.8), (31.5, 74.6),
    (32.9, 74.4), (34.4, 73.8), (35.8, 74.0), (37.0, 74.7),
]

ANDAMAN_NICOBAR = [(13.3, 92.9), (12.4, 92.8), (11.6, 92.7), (10.6, 92.5), (8.1, 93.4), (7.0, 93.8)]
LAKSHADWEEP = [(11.1, 72.7), (10.5, 72.6), (10.0, 73.0)]


def build_india_hotspot_map(
    cities: list[dict[str, Any]],
    selected_city: str = "All",
    height: int = 420,
) -> go.Figure:
    """Build an interactive offline-capable dark-navy & teal hotspot map of India."""
    fig = go.Figure()

    # Main India silhouette polygon
    fig.add_trace(
        go.Scatter(
            x=[p[1] for p in INDIA_OUTLINE],
            y=[p[0] for p in INDIA_OUTLINE],
            mode="lines",
            fill="toself",
            fillcolor="rgba(16, 41, 75, 0.90)",
            line=dict(color="rgba(45, 212, 191, 0.50)", width=1.6),
            hoverinfo="skip",
            showlegend=False,
        )
    )

    # Islands
    fig.add_trace(
        go.Scatter(
            x=[p[1] for p in ANDAMAN_NICOBAR],
            y=[p[0] for p in ANDAMAN_NICOBAR],
            mode="markers",
            marker=dict(size=5, color="#14325b", line=dict(color="rgba(45,212,191,0.5)", width=1)),
            hoverinfo="skip",
            showlegend=False,
        )
    )
    fig.add_trace(
        go.Scatter(
            x=[p[1] for p in LAKSHADWEEP],
            y=[p[0] for p in LAKSHADWEEP],
            mode="markers",
            marker=dict(size=4.5, color="#14325b", line=dict(color="rgba(45,212,191,0.5)", width=1)),
            hoverinfo="skip",
            showlegend=False,
        )
    )

    valid = [c for c in cities if c.get("lat") is not None and c.get("lng") is not None]
    if valid:
        max_total = max(1, max(int(c["total"]) for c in valid))

        # Faint network arcs from top hotspot
        top = valid[0]
        for c in valid[1:7]:
            fig.add_trace(
                go.Scatter(
                    x=[top["lng"], c["lng"]],
                    y=[top["lat"], c["lat"]],
                    mode="lines",
                    line=dict(color="rgba(45, 212, 191, 0.14)", width=1, dash="dot"),
                    hoverinfo="skip",
                    showlegend=False,
                )
            )

        # Split by severity for clean legend
        groups = [
            ("Critical", "#f43f5e", lambda c: c["critical"] >= 2),
            ("Elevated", "#f59e0b", lambda c: c["critical"] == 1 or (c["critical"] == 0 and c["high"] >= 2)),
            ("Normal", "#2dd4bf", lambda c: c["critical"] == 0 and c["high"] < 2),
        ]
        for label, color, pred in groups:
            pts = [c for c in valid if pred(c)]
            if not pts:
                continue
            sizes = [14 + (int(c["total"]) / max_total) * 22 for c in pts]
            # Outer glow ring
            fig.add_trace(
                go.Scatter(
                    x=[c["lng"] for c in pts],
                    y=[c["lat"] for c in pts],
                    mode="markers",
                    marker=dict(size=[s + 12 for s in sizes], color=color, opacity=0.18, line=dict(width=0)),
                    hoverinfo="skip",
                    showlegend=False,
                )
            )
            # Main interactive marker
            fig.add_trace(
                go.Scatter(
                    x=[c["lng"] for c in pts],
                    y=[c["lat"] for c in pts],
                    mode="markers+text",
                    name=label,
                    text=[str(c["total"]) for c in pts],
                    textposition="middle center",
                    textfont=dict(color="#040a14", size=9, family="JetBrains Mono, monospace"),
                    marker=dict(
                        size=sizes,
                        color=color,
                        opacity=0.88,
                        line=dict(
                            color=["#ffffff" if c["city"] == selected_city else "#040a14" for c in pts],
                            width=[2.5 if c["city"] == selected_city else 1.2 for c in pts],
                        ),
                    ),
                    customdata=[
                        [c["city"], c["state"], c["total"], c["resolved"], c["open"], c["critical"], c["resolutionRate"]]
                        for c in pts
                    ],
                    hovertemplate=(
                        "<b>%{customdata[0]}</b> (%{customdata[1]})<br>"
                        "Total: %{customdata[2]}<br>"
                        "Resolved: %{customdata[3]} (%{customdata[6]}%)<br>"
                        "Open: %{customdata[4]} · Critical: %{customdata[5]}"
                        "<extra></extra>"
                    ),
                )
            )

    fig.update_layout(
        paper_bgcolor="rgba(4, 10, 20, 0.72)",
        plot_bgcolor="rgba(4, 10, 20, 0.72)",
        height=height,
        margin=dict(l=8, r=8, t=12, b=10),
        xaxis=dict(
            range=[66.8, 98.5],
            showgrid=True,
            gridcolor="rgba(45, 212, 191, 0.06)",
            showticklabels=False,
            zeroline=False,
            fixedrange=True,
        ),
        yaxis=dict(
            range=[5.8, 38.2],
            scaleanchor="x",
            scaleratio=1.08,
            showgrid=True,
            gridcolor="rgba(45, 212, 191, 0.06)",
            showticklabels=False,
            zeroline=False,
            fixedrange=True,
        ),
        legend=dict(
            orientation="h",
            yanchor="top",
            y=0.98,
            xanchor="left",
            x=0.02,
            bgcolor="rgba(7, 17, 33, 0.85)",
            bordercolor="rgba(71, 85, 105, 0.5)",
            borderwidth=1,
            font=dict(color="#cbd5e1", size=11),
        ),
        hoverlabel=dict(
            bgcolor="rgba(7, 17, 33, 0.96)",
            bordercolor="rgba(45, 212, 191, 0.45)",
            font=dict(color="#f1f5f9", size=12),
        ),
    )
    return fig
