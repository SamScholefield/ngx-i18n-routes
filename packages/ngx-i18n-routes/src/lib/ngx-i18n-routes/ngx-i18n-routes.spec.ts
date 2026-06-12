import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgxI18nRoutes } from './ngx-i18n-routes';

describe('NgxI18nRoutes', () => {
  let component: NgxI18nRoutes;
  let fixture: ComponentFixture<NgxI18nRoutes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxI18nRoutes],
    }).compileComponents();

    fixture = TestBed.createComponent(NgxI18nRoutes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
