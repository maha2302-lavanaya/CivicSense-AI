"""Interactive Plotly charts styled for the dark navy & teal CivicSense AI theme."""

from __future__ import annotations

from typing import Any

import plotly.graph_objects as go

from modules.config import PRIORITY_CHART_COLORS, STATUS_CHART_COLORS

BASE_LAYOUT = dict(
    paper_bgcolor="rgba(10, 23, 45, 0.0)",
    plot_bgcolor="rgba(7, 17, 33, 0.0)",
    font=dict(family="Plus Jakarta Sans, Inter, sans-serif", color="#cbd5e1", size=12),
    margin=dict(l=12, r=12, t=22, b=16),
    hoverlabel=dict(
        bgcolor="rgba(7, 17, 33, 0.96)",
        bordercolor="rgba(45, 212, 191, 0.45)",
        font=dict(color="#f1f5f9", size=12),
    ),
    legend=dict(orientation="h", yanchor="bottom", y=-0.26, xanchor="center", x=0.5, font=dict(size=11)),
)


def monthly_trend_chart(data: list[dict[str, Any]]) -> go.Figure:
    labels = [d["label"] for d in data]
    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=labels,
            y=[d["reported"] for d in data],
            name="Reported",
            mode="lines+markers",
            line=dict(color="#2dd4bf", width=2.8, shape="spline"),
            marker=dict(size=6, color="#5eead4"),
            fill="tozeroy",
            fillcolor="rgba(45, 212, 191, 0.16)",
        )
    )
    fig.add_trace(
        go.Scatter(
            x=labels,
            y=[d["resolved"] for d in data],
            name="Resolved",
            mode="lines+markers",
            line=dict(color="#10b981", width=2.4, shape="spline"),
            marker=dict(size=6, color="#34d399"),
            fill="tozeroy",
            fillcolor="rgba(16, 185, 129, 0.13)",
        )
    )
    fig.update_layout(
        **BASE_LAYOUT,
        height=295,
        hovermode="x unified",
        xaxis=dict(showgrid=False, color="#94a3b8"),
        yaxis=dict(gridcolor="rgba(148,163,184,0.1)", color="#94a3b8", dtick=2 if max([d["reported"] for d in data] + [1]) < 12 else None),
    )
    return fig


def category_bar_chart(data: list[dict[str, Any]]) -> go.Figure:
    top = list(reversed(data[:8]))
    names = [d["category"] if len(d["category"]) <= 20 else d["category"][:18] + "…" for d in top]
    fig = go.Figure()
    fig.add_trace(
        go.Bar(
            y=names,
            x=[d["resolved"] for d in top],
            name="Resolved",
            orientation="h",
            marker_color="#10b981",
            customdata=[d["category"] for d in top],
            hovertemplate="%{customdata}<br>Resolved: %{x}<extra></extra>",
        )
    )
    fig.add_trace(
        go.Bar(
            y=names,
            x=[d["open"] for d in top],
            name="Open",
            orientation="h",
            marker_color="#14b8a6",
            customdata=[d["category"] for d in top],
            hovertemplate="%{customdata}<br>Open: %{x}<extra></extra>",
        )
    )
    fig.update_layout(
        **BASE_LAYOUT,
        height=310,
        barmode="stack",
        xaxis=dict(gridcolor="rgba(148,163,184,0.1)", color="#94a3b8"),
        yaxis=dict(showgrid=False, color="#e2e8f0", automargin=True),
    )
    return fig


def status_donut_chart(data: list[dict[str, Any]]) -> go.Figure:
    total = sum(int(d["count"]) for d in data)
    labels = [d["status"] for d in data]
    values = [int(d["count"]) for d in data]
    colors = [STATUS_CHART_COLORS.get(s, "#2dd4bf") for s in labels]
    fig = go.Figure(
        data=[
            go.Pie(
                labels=labels,
                values=values,
                hole=0.64,
                marker=dict(colors=colors, line=dict(color="#040a14", width=2)),
                textinfo="none",
                hovertemplate="%{label}: %{value} (%{percent})<extra></extra>",
            )
        ]
    )
    fig.update_layout(
        **BASE_LAYOUT,
        height=290,
        annotations=[
            dict(
                text=f"<b>{total}</b><br><span style='font-size:10px;color:#94a3b8'>Reports</span>",
                x=0.5,
                y=0.5,
                font=dict(size=20, color="#ffffff", family="JetBrains Mono, monospace"),
                showarrow=False,
            )
        ],
    )
    return fig


def priority_bar_chart(data: list[dict[str, Any]]) -> go.Figure:
    labels = [d["priority"] for d in data]
    values = [int(d["count"]) for d in data]
    colors = [PRIORITY_CHART_COLORS.get(p, "#2dd4bf") for p in labels]
    layout = {k: v for k, v in BASE_LAYOUT.items() if k != "legend"}
    fig = go.Figure(
        data=[
            go.Bar(
                x=labels,
                y=values,
                marker=dict(color=colors, line=dict(color="rgba(0,0,0,0)")),
                hovertemplate="%{x}: %{y} reports<extra></extra>",
            )
        ]
    )
    fig.update_layout(
        **layout,
        height=270,
        showlegend=False,
        xaxis=dict(showgrid=False, color="#e2e8f0"),
        yaxis=dict(gridcolor="rgba(148,163,184,0.1)", color="#94a3b8"),
    )
    return fig


def department_sla_chart(data: list[dict[str, Any]]) -> go.Figure:
    layout = {k: v for k, v in BASE_LAYOUT.items() if k != "legend"}
    fig = go.Figure(
        data=[
            go.Bar(
                x=[d["code"] for d in data],
                y=[d["resolutionRate"] for d in data],
                customdata=[[d["name"], d["resolved"], d["total"], d["slaHours"]] for d in data],
                marker=dict(color="#2dd4bf"),
                hovertemplate="<b>%{customdata[0]}</b><br>Resolution: %{y}%<br>Closed: %{customdata[1]}/%{customdata[2]}<br>Target SLA: %{customdata[3]}h<extra></extra>",
            )
        ]
    )
    fig.update_layout(
        **layout,
        height=310,
        showlegend=False,
        xaxis=dict(showgrid=False, color="#e2e8f0"),
        yaxis=dict(gridcolor="rgba(148,163,184,0.1)", color="#94a3b8", ticksuffix="%", range=[0, 105]),
    )
    return fig
