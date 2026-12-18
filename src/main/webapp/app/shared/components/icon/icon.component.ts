import { Component, Input } from "@angular/core";
@Component({
  selector: "ui-icon",
  template: '<svg aria-hidden="true"><use [attr.href]="ref"/></svg>',
})
export class IconComponent {
  ref = "";

  /** Converts icon name `v` into a reference to a symbol in the inline SVG sprite. */
  @Input() set name(v: string) {
    this.ref = "#" + v;
  }
}
